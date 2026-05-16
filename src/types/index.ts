export interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  html_url: string;
  topics: string[];
  default_branch: string;
  open_issues_count: number;
  fork: boolean;
  license: { spdx_id: string | null; name: string } | null;
}

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  blog: string | null;
  location: string | null;
}

/** A single tech in the developer's adoption timeline. */
export interface TechEvolutionEntry {
  tech: string;
  firstSeen: string;
}

/** Full analysis of a single repository. */
export interface RepoDeepData {
  name: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  languagesByBytes: Record<string, number>;
  topics: string[];
  createdAt: string;
  pushedAt: string;
  lastCommitDate: string | null;
  recentCommitCount: number;
  uniqueAuthors: number;
  hasReadme: boolean;
  readmePreview: string | null;
  hasCI: boolean;
  hasTests: boolean;
  hasLicense: boolean;
  isProductionGrade: boolean;
  isActive: boolean;
  techStack: string[];
  openIssues: number;
  htmlUrl: string;
}

/** Contribution rhythm derived from the GraphQL contribution calendar. */
export interface ContributionPatterns {
  totalLastYear: number;
  longestStreak: number;
  currentStreak: number;
  mostActiveDayOfWeek: string;
  mostActiveMonth: string;
  weeklyCalendar: Array<{ date: string; count: number }>;
}

/** Deduplicated tech stack across the developer's top repos. */
export interface TechStackProfile {
  frameworks: string[];
  stateManagement: string[];
  uiLibraries: string[];
  databases: string[];
  testing: string[];
  devops: string[];
  auth: string[];
  payments: string[];
  ai: string[];
}

/** Category key into TechStackProfile. */
export type TechCategory = keyof TechStackProfile;

export interface BuilderProfile {
  shipperScore: number; // 0-100
  explorerScore: number; // 0-100 (tech diversity)
  collaboratorScore: number; // 0-100
  openSourceScore: number; // 0-100
  specialization: string; // "Full-stack", "Backend", "AI Engineer", etc.
  primaryDomain: string; // "SaaS", "DevTools", "AI", "Web3", etc.
}

export interface ProcessedGitHubData {
  user: GitHubUser;
  repos: GitHubRepo[];
  deepRepos: RepoDeepData[]; // top 10 with full analysis
  languageDistribution: Record<string, number>; // by bytes (% of total)
  techEvolution: TechEvolutionEntry[];
  techStack: TechStackProfile;
  contributionPatterns: ContributionPatterns;
  topRepos: GitHubRepo[];
  pinnedRepos: GitHubRepo[];
  totalStars: number;
  accountAgeYears: number;
  recentlyActive: boolean;
  builderProfile: BuilderProfile;
  organizations: string[];
  followersFollowingRatio: number;
}

export interface GeneratedStory {
  username: string;
  narrative: string; // 5 paragraphs separated by \n\n
  personalityTag: string;
  techJourney: string;
  headline: string;
  strengths: string[];
  uniqueSignals: string[];
  generatedAt: Date;
}

/** Shape returned by `GET /api/github` / `POST /api/story` on failure. */
export interface ApiError {
  error: string;
}
