import mongoose, { Schema, type Model } from "mongoose";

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

export interface StoryDoc {
  username: string;
  narrative: string;
  personalityTag: string;
  techJourney: string;
  headline: string;
  strengths: string[];
  uniqueSignals: string[];
  generatedAt: Date;
}

const StorySchema = new Schema<StoryDoc>({
  username: { type: String, required: true, unique: true, index: true },
  narrative: { type: String, required: true },
  personalityTag: { type: String, required: true },
  techJourney: { type: String, required: true },
  headline: { type: String, default: "" },
  strengths: { type: [String], default: [] },
  uniqueSignals: { type: [String], default: [] },
  generatedAt: { type: Date, required: true, default: Date.now },
});

/** Mongoose model for cached developer stories. */
export const Story: Model<StoryDoc> =
  (mongoose.models.Story as Model<StoryDoc>) ??
  mongoose.model<StoryDoc>("Story", StorySchema);
