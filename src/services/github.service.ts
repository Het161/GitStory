import type {
  BuilderProfile,
  ContributionPatterns,
  GitHubRepo,
  GitHubUser,
  ProcessedGitHubData,
  RepoDeepData,
  TechCategory,
  TechEvolutionEntry,
  TechStackProfile,
} from "@/types";

const GITHUB_API = "https://api.github.com";
const GITHUB_GRAPHQL = "https://api.github.com/graphql";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SIXTY_DAYS_MS = 60 * 24 * 60 * 60 * 1000;
const YEAR_MS = 1000 * 60 * 60 * 24 * 365;
const DEEP_REPO_COUNT = 10;

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/* ============================================================ *
 * Low-level fetch helpers
 * ============================================================ */

function githubToken(): string | undefined {
  const t = process.env.GITHUB_TOKEN;
  return t && t.trim().length > 0 ? t.trim() : undefined;
}

function restHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "GitStory-App",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const t = githubToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  return headers;
}

/**
 * True when a response was rejected for rate limiting rather than for the
 * request itself. GitHub signals this as 403 with no remaining quota, or as
 * 429 for secondary (abuse) limits.
 */
function isRateLimited(res: Response): boolean {
  if (res.status === 429) return true;
  return res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0";
}

/** GET a GitHub REST endpoint as JSON; returns null on any failure. */
async function ghGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${GITHUB_API}${path}`, {
      headers: restHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function decodeBase64(value: string): string {
  try {
    return Buffer.from(value, "base64").toString("utf-8");
  } catch {
    return "";
  }
}

function dedupe<T>(values: T[]): T[] {
  return [...new Set(values)];
}

/* ============================================================ *
 * Tech-stack detection
 * ============================================================ */

interface TechHit {
  category: TechCategory;
  label: string;
}

/** npm package name (lowercased) -> tech. */
const NPM_TECH: Record<string, TechHit> = {
  next: { category: "frameworks", label: "Next.js" },
  react: { category: "frameworks", label: "React" },
  vue: { category: "frameworks", label: "Vue" },
  nuxt: { category: "frameworks", label: "Nuxt" },
  svelte: { category: "frameworks", label: "Svelte" },
  "@angular/core": { category: "frameworks", label: "Angular" },
  express: { category: "frameworks", label: "Express" },
  fastify: { category: "frameworks", label: "Fastify" },
  "@nestjs/core": { category: "frameworks", label: "NestJS" },
  "@remix-run/react": { category: "frameworks", label: "Remix" },
  astro: { category: "frameworks", label: "Astro" },
  "react-native": { category: "frameworks", label: "React Native" },
  expo: { category: "frameworks", label: "Expo" },
  electron: { category: "frameworks", label: "Electron" },
  redux: { category: "stateManagement", label: "Redux" },
  "@reduxjs/toolkit": { category: "stateManagement", label: "Redux Toolkit" },
  zustand: { category: "stateManagement", label: "Zustand" },
  jotai: { category: "stateManagement", label: "Jotai" },
  recoil: { category: "stateManagement", label: "Recoil" },
  "@tanstack/react-query": {
    category: "stateManagement",
    label: "TanStack Query",
  },
  "react-query": { category: "stateManagement", label: "TanStack Query" },
  mobx: { category: "stateManagement", label: "MobX" },
  tailwindcss: { category: "uiLibraries", label: "Tailwind CSS" },
  "@mui/material": { category: "uiLibraries", label: "Material UI" },
  "@chakra-ui/react": { category: "uiLibraries", label: "Chakra UI" },
  "@radix-ui/react-dialog": { category: "uiLibraries", label: "Radix UI" },
  "@mantine/core": { category: "uiLibraries", label: "Mantine" },
  "styled-components": { category: "uiLibraries", label: "styled-components" },
  "framer-motion": { category: "uiLibraries", label: "Framer Motion" },
  bootstrap: { category: "uiLibraries", label: "Bootstrap" },
  prisma: { category: "databases", label: "Prisma" },
  "@prisma/client": { category: "databases", label: "Prisma" },
  mongoose: { category: "databases", label: "Mongoose" },
  typeorm: { category: "databases", label: "TypeORM" },
  "drizzle-orm": { category: "databases", label: "Drizzle" },
  sequelize: { category: "databases", label: "Sequelize" },
  pg: { category: "databases", label: "PostgreSQL" },
  mongodb: { category: "databases", label: "MongoDB" },
  redis: { category: "databases", label: "Redis" },
  "@supabase/supabase-js": { category: "databases", label: "Supabase" },
  firebase: { category: "databases", label: "Firebase" },
  jest: { category: "testing", label: "Jest" },
  vitest: { category: "testing", label: "Vitest" },
  mocha: { category: "testing", label: "Mocha" },
  "@playwright/test": { category: "testing", label: "Playwright" },
  playwright: { category: "testing", label: "Playwright" },
  cypress: { category: "testing", label: "Cypress" },
  "@testing-library/react": { category: "testing", label: "Testing Library" },
  "next-auth": { category: "auth", label: "NextAuth" },
  "@clerk/nextjs": { category: "auth", label: "Clerk" },
  "@clerk/clerk-react": { category: "auth", label: "Clerk" },
  "@auth0/auth0-react": { category: "auth", label: "Auth0" },
  passport: { category: "auth", label: "Passport" },
  jsonwebtoken: { category: "auth", label: "JWT" },
  stripe: { category: "payments", label: "Stripe" },
  "@stripe/stripe-js": { category: "payments", label: "Stripe" },
  razorpay: { category: "payments", label: "Razorpay" },
  "@paddle/paddle-js": { category: "payments", label: "Paddle" },
  openai: { category: "ai", label: "OpenAI" },
  "@anthropic-ai/sdk": { category: "ai", label: "Anthropic" },
  langchain: { category: "ai", label: "LangChain" },
  "@langchain/core": { category: "ai", label: "LangChain" },
  "groq-sdk": { category: "ai", label: "Groq" },
  "@google/generative-ai": { category: "ai", label: "Google Gemini" },
  ai: { category: "ai", label: "Vercel AI SDK" },
  "@huggingface/inference": { category: "ai", label: "Hugging Face" },
};

/** Python package name -> tech. */
const PY_TECH: Record<string, TechHit> = {
  fastapi: { category: "frameworks", label: "FastAPI" },
  django: { category: "frameworks", label: "Django" },
  flask: { category: "frameworks", label: "Flask" },
  starlette: { category: "frameworks", label: "Starlette" },
  pytest: { category: "testing", label: "Pytest" },
  sqlalchemy: { category: "databases", label: "SQLAlchemy" },
  psycopg2: { category: "databases", label: "PostgreSQL" },
  "psycopg2-binary": { category: "databases", label: "PostgreSQL" },
  pymongo: { category: "databases", label: "MongoDB" },
  alembic: { category: "databases", label: "Alembic" },
  openai: { category: "ai", label: "OpenAI" },
  anthropic: { category: "ai", label: "Anthropic" },
  langchain: { category: "ai", label: "LangChain" },
  transformers: { category: "ai", label: "Transformers" },
  torch: { category: "ai", label: "PyTorch" },
  tensorflow: { category: "ai", label: "TensorFlow" },
  "scikit-learn": { category: "ai", label: "scikit-learn" },
  groq: { category: "ai", label: "Groq" },
  stripe: { category: "payments", label: "Stripe" },
  razorpay: { category: "payments", label: "Razorpay" },
  authlib: { category: "auth", label: "Authlib" },
  pyjwt: { category: "auth", label: "JWT" },
};

const GO_TECH: Record<string, TechHit> = {
  "gin-gonic/gin": { category: "frameworks", label: "Gin" },
  "labstack/echo": { category: "frameworks", label: "Echo" },
  "gofiber/fiber": { category: "frameworks", label: "Fiber" },
  "gorm.io/gorm": { category: "databases", label: "GORM" },
};

const RUST_TECH: Record<string, TechHit> = {
  "actix-web": { category: "frameworks", label: "Actix Web" },
  axum: { category: "frameworks", label: "Axum" },
  rocket: { category: "frameworks", label: "Rocket" },
  tokio: { category: "frameworks", label: "Tokio" },
  diesel: { category: "databases", label: "Diesel" },
  sqlx: { category: "databases", label: "SQLx" },
};

const RUBY_TECH: Record<string, TechHit> = {
  rails: { category: "frameworks", label: "Rails" },
  sinatra: { category: "frameworks", label: "Sinatra" },
  rspec: { category: "testing", label: "RSpec" },
  devise: { category: "auth", label: "Devise" },
};

function detectFromPackageJson(content: string): TechHit[] {
  try {
    const pkg = JSON.parse(content) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    const deps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
    };
    const hits: TechHit[] = [];
    for (const dep of Object.keys(deps)) {
      const hit = NPM_TECH[dep.toLowerCase()];
      if (hit) hits.push(hit);
    }
    return hits;
  } catch {
    return [];
  }
}

function detectFromRequirements(content: string): TechHit[] {
  const hits: TechHit[] = [];
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("-")) continue;
    const name = line.split(/[=<>!~[\];\s]/)[0].toLowerCase();
    const hit = PY_TECH[name];
    if (hit) hits.push(hit);
  }
  return hits;
}

function detectBySubstring(
  content: string,
  map: Record<string, TechHit>,
): TechHit[] {
  const lower = content.toLowerCase();
  const hits: TechHit[] = [];
  for (const [key, hit] of Object.entries(map)) {
    if (lower.includes(key.toLowerCase())) hits.push(hit);
  }
  return hits;
}

function detectManifest(fileName: string, content: string): TechHit[] {
  switch (fileName.toLowerCase()) {
    case "package.json":
      return detectFromPackageJson(content);
    case "requirements.txt":
      return detectFromRequirements(content);
    case "pyproject.toml":
      return detectBySubstring(content, PY_TECH);
    case "cargo.toml":
      return detectBySubstring(content, RUST_TECH);
    case "go.mod":
      return detectBySubstring(content, GO_TECH);
    case "gemfile":
      return detectBySubstring(content, RUBY_TECH);
    default:
      return [];
  }
}

const MANIFEST_FILES = [
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "Cargo.toml",
  "go.mod",
  "Gemfile",
];

/* ============================================================ *
 * Per-repo deep analysis
 * ============================================================ */

interface TreeEntry {
  path: string;
  type: string;
}
interface TreeResponse {
  tree?: TreeEntry[];
}
interface CommitResponse {
  commit: {
    author: { date: string; email?: string } | null;
    committer: { date: string } | null;
  };
  author: { login: string } | null;
}
interface ReadmeResponse {
  content?: string;
}
interface ContentsEntry {
  name: string;
}

async function fetchFileContent(
  owner: string,
  repo: string,
  path: string,
): Promise<string | null> {
  const file = await ghGet<{ content?: string }>(
    `/repos/${owner}/${repo}/contents/${path}`,
  );
  if (!file?.content) return null;
  return decodeBase64(file.content);
}

/** Fully analyze one repository. Network failures degrade to partial data. */
async function analyzeRepo(
  owner: string,
  repo: GitHubRepo,
): Promise<{ data: RepoDeepData; hits: TechHit[] }> {
  const name = repo.name;

  const [languages, commits, readme, tree] = await Promise.all([
    ghGet<Record<string, number>>(`/repos/${owner}/${name}/languages`),
    ghGet<CommitResponse[]>(`/repos/${owner}/${name}/commits?per_page=100`),
    ghGet<ReadmeResponse>(`/repos/${owner}/${name}/readme`),
    ghGet<TreeResponse>(
      `/repos/${owner}/${name}/git/trees/${repo.default_branch}`,
    ),
  ]);

  const languagesByBytes = languages ?? {};
  const commitList = commits ?? [];
  const recentCommitCount = commitList.length;
  const lastCommitDate =
    commitList[0]?.commit.committer?.date ??
    commitList[0]?.commit.author?.date ??
    null;

  const authorSet = new Set<string>();
  for (const commit of commitList) {
    const id = commit.author?.login ?? commit.commit.author?.email;
    if (id) authorSet.add(id.toLowerCase());
  }
  const uniqueAuthors =
    authorSet.size > 0 ? authorSet.size : recentCommitCount > 0 ? 1 : 0;

  const hasReadme = Boolean(readme?.content);
  const readmePreview = hasReadme
    ? decodeBase64(readme?.content ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 500)
    : null;

  // Root-level file/directory signals.
  const rootEntries = tree?.tree ?? [];
  const rootFiles = rootEntries
    .filter((e) => e.type === "blob")
    .map((e) => e.path.toLowerCase());
  const rootDirs = rootEntries
    .filter((e) => e.type === "tree")
    .map((e) => e.path.toLowerCase());

  const devopsHits: TechHit[] = [];
  if (
    rootFiles.some(
      (p) => p === "dockerfile" || p.startsWith("docker-compose") || p.startsWith("compose.y"),
    )
  ) {
    devopsHits.push({ category: "devops", label: "Docker" });
  }
  if (rootFiles.some((p) => p.endsWith(".tf"))) {
    devopsHits.push({ category: "devops", label: "Terraform" });
  }
  if (
    rootDirs.some(
      (d) => d === "k8s" || d === "kubernetes" || d === "helm" || d === ".helm",
    )
  ) {
    devopsHits.push({ category: "devops", label: "Kubernetes" });
  }

  const hasGithubDir = rootDirs.includes(".github");
  const hasTestDir = rootDirs.some((d) =>
    ["test", "tests", "__tests__", "spec", "e2e"].includes(d),
  );
  const hasTestFileAtRoot = rootFiles.some((p) => /\.(test|spec)\./.test(p));
  const presentManifests = MANIFEST_FILES.filter((m) =>
    rootFiles.includes(m.toLowerCase()),
  );

  // Second wave: CI check + manifest contents.
  const [workflows, manifestContents] = await Promise.all([
    hasGithubDir
      ? ghGet<ContentsEntry[]>(
          `/repos/${owner}/${name}/contents/.github/workflows`,
        )
      : Promise.resolve<ContentsEntry[] | null>(null),
    Promise.all(presentManifests.map((m) => fetchFileContent(owner, name, m))),
  ]);

  const hasCI =
    workflows !== null && workflows.some((f) => /\.ya?ml$/i.test(f.name));

  const hits: TechHit[] = [...devopsHits];
  presentManifests.forEach((manifest, index) => {
    const content = manifestContents[index];
    if (content) hits.push(...detectManifest(manifest, content));
  });

  const hasTests =
    hasTestDir ||
    hasTestFileAtRoot ||
    hits.some((h) => h.category === "testing");
  const hasLicense = repo.license != null;
  const isActive =
    Date.now() - new Date(repo.pushed_at).getTime() <= SIXTY_DAYS_MS;
  const isProductionGrade =
    hasReadme && hasCI && hasTests && hasLicense && recentCommitCount > 10;

  const data: RepoDeepData = {
    name: repo.name,
    description: repo.description,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    language: repo.language,
    languagesByBytes,
    topics: repo.topics ?? [],
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    lastCommitDate,
    recentCommitCount,
    uniqueAuthors,
    hasReadme,
    readmePreview,
    hasCI,
    hasTests,
    hasLicense,
    isProductionGrade,
    isActive,
    techStack: dedupe(hits.map((h) => h.label)),
    openIssues: repo.open_issues_count,
    htmlUrl: repo.html_url,
  };

  return { data, hits };
}

function minimalRepoData(repo: GitHubRepo): RepoDeepData {
  return {
    name: repo.name,
    description: repo.description,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    language: repo.language,
    languagesByBytes: {},
    topics: repo.topics ?? [],
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    lastCommitDate: null,
    recentCommitCount: 0,
    uniqueAuthors: 1,
    hasReadme: false,
    readmePreview: null,
    hasCI: false,
    hasTests: false,
    hasLicense: repo.license != null,
    isProductionGrade: false,
    isActive: Date.now() - new Date(repo.pushed_at).getTime() <= SIXTY_DAYS_MS,
    techStack: [],
    openIssues: repo.open_issues_count,
    htmlUrl: repo.html_url,
  };
}

/** analyzeRepo wrapped so one repo's failure never kills the whole story. */
async function safeAnalyze(
  owner: string,
  repo: GitHubRepo,
): Promise<{ data: RepoDeepData; hits: TechHit[] }> {
  try {
    return await analyzeRepo(owner, repo);
  } catch {
    return { data: minimalRepoData(repo), hits: [] };
  }
}

/* ============================================================ *
 * Organizations + GraphQL (contributions, pinned repos)
 * ============================================================ */

async function fetchOrganizations(login: string): Promise<string[]> {
  const orgs = await ghGet<Array<{ login: string }>>(
    `/users/${encodeURIComponent(login)}/orgs`,
  );
  return orgs ? orgs.map((o) => o.login) : [];
}

const EMPTY_CONTRIBUTIONS: ContributionPatterns = {
  totalLastYear: 0,
  longestStreak: 0,
  currentStreak: 0,
  mostActiveDayOfWeek: "—",
  mostActiveMonth: "—",
  weeklyCalendar: [],
};

interface GraphQLDay {
  contributionCount: number;
  date: string;
  weekday: number;
}
interface GraphQLResponse {
  data?: {
    user?: {
      contributionsCollection?: {
        contributionCalendar?: {
          totalContributions: number;
          weeks: Array<{ contributionDays: GraphQLDay[] }>;
        };
      };
      pinnedItems?: { nodes: Array<{ name?: string }> };
    };
  };
}

function buildContributionPatterns(
  totalContributions: number,
  weeks: Array<{ contributionDays: GraphQLDay[] }>,
): ContributionPatterns {
  const days = weeks.flatMap((w) => w.contributionDays);
  if (days.length === 0) return EMPTY_CONTRIBUTIONS;

  const weeklyCalendar = days.map((d) => ({
    date: d.date,
    count: d.contributionCount,
  }));

  let longestStreak = 0;
  let running = 0;
  for (const day of days) {
    if (day.contributionCount > 0) {
      running += 1;
      longestStreak = Math.max(longestStreak, running);
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].contributionCount > 0) currentStreak += 1;
    else break;
  }

  const dowTotals = new Array<number>(7).fill(0);
  const monthTotals = new Array<number>(12).fill(0);
  for (const day of days) {
    dowTotals[day.weekday] += day.contributionCount;
    monthTotals[new Date(day.date).getUTCMonth()] += day.contributionCount;
  }

  return {
    totalLastYear: totalContributions,
    longestStreak,
    currentStreak,
    mostActiveDayOfWeek: DAY_NAMES[dowTotals.indexOf(Math.max(...dowTotals))],
    mostActiveMonth: MONTH_NAMES[monthTotals.indexOf(Math.max(...monthTotals))],
    weeklyCalendar,
  };
}

async function fetchGraphQL(
  login: string,
): Promise<{ contributionPatterns: ContributionPatterns; pinnedNames: string[] }> {
  const token = githubToken();
  // The GraphQL API requires authentication.
  if (!token) {
    return { contributionPatterns: EMPTY_CONTRIBUTIONS, pinnedNames: [] };
  }

  const query = `query($username: String!) {
    user(login: $username) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { contributionCount date weekday } }
        }
      }
      pinnedItems(first: 6, types: REPOSITORY) {
        nodes { ... on Repository { name } }
      }
    }
  }`;

  try {
    const res = await fetch(GITHUB_GRAPHQL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "GitStory-App",
      },
      cache: "no-store",
      body: JSON.stringify({ query, variables: { username: login } }),
    });
    if (!res.ok) {
      return { contributionPatterns: EMPTY_CONTRIBUTIONS, pinnedNames: [] };
    }

    const json = (await res.json()) as GraphQLResponse;
    const calendar =
      json.data?.user?.contributionsCollection?.contributionCalendar;
    const pinnedNames = (json.data?.user?.pinnedItems?.nodes ?? [])
      .map((n) => n.name)
      .filter((n): n is string => Boolean(n));

    const contributionPatterns = calendar
      ? buildContributionPatterns(calendar.totalContributions, calendar.weeks)
      : EMPTY_CONTRIBUTIONS;

    return { contributionPatterns, pinnedNames };
  } catch {
    return { contributionPatterns: EMPTY_CONTRIBUTIONS, pinnedNames: [] };
  }
}

/* ============================================================ *
 * Cross-repo insights
 * ============================================================ */

function mostCommonLanguage(repos: GitHubRepo[]): string | null {
  const counts: Record<string, number> = {};
  for (const repo of repos) {
    if (repo.language) counts[repo.language] = (counts[repo.language] ?? 0) + 1;
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return sorted[0]?.[0] ?? null;
}

const FRONTEND_FRAMEWORKS = [
  "Next.js",
  "React",
  "Vue",
  "Nuxt",
  "Svelte",
  "Angular",
  "Astro",
  "Remix",
  "React Native",
  "Expo",
];
const BACKEND_FRAMEWORKS = [
  "Express",
  "Fastify",
  "NestJS",
  "FastAPI",
  "Django",
  "Flask",
  "Starlette",
  "Gin",
  "Echo",
  "Fiber",
  "Rails",
  "Sinatra",
  "Actix Web",
  "Axum",
  "Rocket",
];

function inferSpecialization(
  techStack: TechStackProfile,
  repos: GitHubRepo[],
): string {
  const hasFrontend =
    techStack.frameworks.some((f) => FRONTEND_FRAMEWORKS.includes(f)) ||
    techStack.uiLibraries.length > 0;
  const hasBackend =
    techStack.frameworks.some((f) => BACKEND_FRAMEWORKS.includes(f)) ||
    techStack.databases.length > 0;

  if (techStack.ai.length >= 2) return "AI Engineer";
  if (hasFrontend && hasBackend) return "Full-stack";
  if (hasFrontend) return "Frontend";
  if (hasBackend) return "Backend";
  if (techStack.devops.length > 0) return "DevOps / Platform";

  const topLang = mostCommonLanguage(repos);
  return topLang ? `${topLang} Developer` : "Generalist";
}

function inferPrimaryDomain(
  techStack: TechStackProfile,
  deepRepos: RepoDeepData[],
): string {
  const topics = deepRepos
    .flatMap((r) => r.topics)
    .map((t) => t.toLowerCase());
  const hasTopic = (kw: string) => topics.some((t) => t.includes(kw));

  if (techStack.ai.length > 0) return "AI";
  if (
    hasTopic("web3") ||
    hasTopic("blockchain") ||
    hasTopic("ethereum") ||
    hasTopic("solidity")
  ) {
    return "Web3";
  }
  if (techStack.payments.length > 0) return "SaaS";
  if (
    hasTopic("cli") ||
    hasTopic("devtools") ||
    hasTopic("developer-tools") ||
    hasTopic("library")
  ) {
    return "DevTools";
  }
  if (techStack.frameworks.length > 0) return "Web / SaaS";
  return "Software";
}

function clamp100(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function computeBuilderProfile(
  deepRepos: RepoDeepData[],
  techStack: TechStackProfile,
  repos: GitHubRepo[],
  user: GitHubUser,
): BuilderProfile {
  const repoCount = Math.max(1, deepRepos.length);

  const productionGrade = deepRepos.filter((r) => r.isProductionGrade).length;
  const shipperScore = clamp100((productionGrade / repoCount) * 100);

  const techCount = Object.values(techStack).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const languageCount = new Set(
    repos.map((r) => r.language).filter(Boolean),
  ).size;
  const explorerScore = clamp100(techCount * 6 + languageCount * 5);

  const collaborative = deepRepos.filter((r) => r.uniqueAuthors > 1).length;
  const collaboratorScore = clamp100((collaborative / repoCount) * 100);

  const totalStars = repos.reduce((s, r) => s + r.stargazers_count, 0);
  const totalForks = repos.reduce((s, r) => s + r.forks_count, 0);
  const reach = totalStars * 2 + totalForks * 3 + user.followers;
  const openSourceScore = clamp100(Math.log10(reach + 1) * 28);

  return {
    shipperScore,
    explorerScore,
    collaboratorScore,
    openSourceScore,
    specialization: inferSpecialization(techStack, repos),
    primaryDomain: inferPrimaryDomain(techStack, deepRepos),
  };
}

function emptyTechStack(): TechStackProfile {
  return {
    frameworks: [],
    stateManagement: [],
    uiLibraries: [],
    databases: [],
    testing: [],
    devops: [],
    auth: [],
    payments: [],
    ai: [],
  };
}

/* ============================================================ *
 * Public API
 * ============================================================ */

/**
 * Fetch a GitHub user and run deep analysis across their top repositories,
 * contribution calendar, tech stack, and builder signals.
 * Throws `Error('USER_NOT_FOUND')` when the user does not exist.
 */
export async function fetchGitHubData(
  username: string,
): Promise<ProcessedGitHubData> {
  const safe = encodeURIComponent(username.trim());

  // --- Required: user + repos ---
  const userRes = await fetch(`${GITHUB_API}/users/${safe}`, {
    headers: restHeaders(),
    cache: "no-store",
  });
  if (userRes.status === 404) throw new Error("USER_NOT_FOUND");
  if (isRateLimited(userRes)) throw new Error("RATE_LIMITED");
  if (!userRes.ok) throw new Error(`GitHub API error (user): ${userRes.status}`);
  const user = (await userRes.json()) as GitHubUser;

  const reposRes = await fetch(
    `${GITHUB_API}/users/${safe}/repos?per_page=100&sort=pushed`,
    { headers: restHeaders(), cache: "no-store" },
  );
  if (isRateLimited(reposRes)) throw new Error("RATE_LIMITED");
  if (!reposRes.ok) {
    throw new Error(`GitHub API error (repos): ${reposRes.status}`);
  }
  const repos = ((await reposRes.json()) as GitHubRepo[]) ?? [];

  // Top repos by most-recently-pushed; prefer the developer's own repos.
  const ownRepos = repos.filter((r) => !r.fork);
  const deepTargets = (ownRepos.length > 0 ? ownRepos : repos)
    .slice()
    .sort(
      (a, b) =>
        new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime(),
    )
    .slice(0, DEEP_REPO_COUNT);

  // --- Parallel: orgs, GraphQL, deep per-repo analysis ---
  const [organizations, graphql, deepResults] = await Promise.all([
    fetchOrganizations(user.login),
    fetchGraphQL(user.login),
    Promise.all(deepTargets.map((repo) => safeAnalyze(user.login, repo))),
  ]);

  const deepRepos = deepResults.map((r) => r.data);
  const allHits = deepResults.flatMap((r) => r.hits);

  // --- Aggregate tech stack ---
  const techStack = emptyTechStack();
  for (const hit of allHits) {
    if (!techStack[hit.category].includes(hit.label)) {
      techStack[hit.category].push(hit.label);
    }
  }

  // --- Language distribution by code volume (bytes) ---
  const byteTotals: Record<string, number> = {};
  for (const repo of deepRepos) {
    for (const [lang, bytes] of Object.entries(repo.languagesByBytes)) {
      byteTotals[lang] = (byteTotals[lang] ?? 0) + bytes;
    }
  }
  const totalBytes = Object.values(byteTotals).reduce((a, b) => a + b, 0);
  const languageDistribution: Record<string, number> = {};
  if (totalBytes > 0) {
    for (const [lang, bytes] of Object.entries(byteTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)) {
      languageDistribution[lang] = Math.round((bytes / totalBytes) * 100);
    }
  } else {
    // Fallback to repo-count distribution if the languages API was unavailable.
    const counts: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) counts[repo.language] = (counts[repo.language] ?? 0) + 1;
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (total > 0) {
      for (const [lang, count] of Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)) {
        languageDistribution[lang] = Math.round((count / total) * 100);
      }
    }
  }

  // --- Tech evolution: unique languages in order of first repo ---
  const reposByCreated = [...repos].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
  const techEvolution: TechEvolutionEntry[] = [];
  const seenTech = new Set<string>();
  for (const repo of reposByCreated) {
    if (repo.language && !seenTech.has(repo.language)) {
      seenTech.add(repo.language);
      techEvolution.push({
        tech: repo.language,
        firstSeen: String(new Date(repo.created_at).getFullYear()),
      });
    }
  }

  // --- Top + pinned repos ---
  const topRepos = [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 3);
  const reposByName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const pinnedRepos = graphql.pinnedNames
    .map((name) => reposByName.get(name.toLowerCase()))
    .filter((r): r is GitHubRepo => Boolean(r));

  // --- Scalar signals ---
  const totalStars = repos.reduce((s, r) => s + r.stargazers_count, 0);
  const accountAgeYears =
    Math.round(
      ((Date.now() - new Date(user.created_at).getTime()) / YEAR_MS) * 10,
    ) / 10;
  const recentlyActive = repos.some(
    (r) => Date.now() - new Date(r.pushed_at).getTime() <= THIRTY_DAYS_MS,
  );
  const followersFollowingRatio =
    Math.round((user.followers / Math.max(1, user.following)) * 100) / 100;

  const builderProfile = computeBuilderProfile(
    deepRepos,
    techStack,
    repos,
    user,
  );

  return {
    user,
    repos,
    deepRepos,
    languageDistribution,
    techEvolution,
    techStack,
    contributionPatterns: graphql.contributionPatterns,
    topRepos,
    pinnedRepos,
    totalStars,
    accountAgeYears,
    recentlyActive,
    builderProfile,
    organizations,
    followersFollowingRatio,
  };
}
