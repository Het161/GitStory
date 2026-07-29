import mongoose, { Schema, type Model } from "mongoose";
import type { GeneratedStory, ProcessedGitHubData } from "@/types";

const MONGODB_URI = process.env.MONGODB_URI;

/** True when a MongoDB connection string is configured. */
export function isDbConfigured(): boolean {
  return Boolean(MONGODB_URI && MONGODB_URI.trim().length > 0);
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

/* Reuse the connection across hot reloads / serverless invocations. */
declare global {
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache =
  globalThis._mongooseCache ?? { conn: null, promise: null };

if (!globalThis._mongooseCache) {
  globalThis._mongooseCache = cached;
}

/**
 * Connect to MongoDB using a cached singleton connection.
 * Throws if `MONGODB_URI` is not configured.
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not defined");
  }
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

/**
 * One cached story, keyed by lowercase username.
 *
 * `githubSnapshot` holds the raw processed GitHub data the story was written
 * from, so a later regeneration can diff against what changed — and so a
 * cache hit can render the whole page without touching the GitHub API.
 */
export interface StoryDoc {
  username: string;
  story: GeneratedStory;
  githubSnapshot: ProcessedGitHubData | null;
  generatedAt: Date;
  viewCount: number;
  /**
   * True when `story` is the local fallback rather than an AI-written one
   * (usually an AI outage). The snapshot is still worth keeping — it is the
   * expensive half — but the story should be retried on the next view.
   */
  provisional: boolean;
}

const StorySchema = new Schema<StoryDoc>({
  username: { type: String, required: true, unique: true, index: true },
  story: { type: Schema.Types.Mixed, required: true },
  githubSnapshot: { type: Schema.Types.Mixed, default: null },
  generatedAt: { type: Date, required: true, default: Date.now },
  viewCount: { type: Number, required: true, default: 0 },
  provisional: { type: Boolean, required: true, default: false },
});

/** Fields written by the pre-cache-layer flat schema, dropped on rewrite. */
export const LEGACY_STORY_FIELDS = [
  "narrative",
  "personalityTag",
  "techJourney",
  "headline",
  "strengths",
  "uniqueSignals",
] as const;

// `mongoose.models` survives hot reloads, so a schema edit during development
// would keep the previously compiled schema — and strict mode silently drops
// writes to any field the stale schema doesn't know about. Recompile instead.
if (process.env.NODE_ENV !== "production" && mongoose.models.Story) {
  delete mongoose.models.Story;
}

/** Mongoose model for cached developer stories. */
export const Story: Model<StoryDoc> =
  (mongoose.models.Story as Model<StoryDoc>) ??
  mongoose.model<StoryDoc>("Story", StorySchema);
