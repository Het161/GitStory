import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import Navbar from "@/components/Navbar";
import Wordmark from "@/components/Wordmark";
import StoryHero from "@/components/StoryHero";
import DeveloperStory from "@/components/DeveloperStory";
import BuilderRadar from "@/components/BuilderRadar";
import StrengthsSection from "@/components/StrengthsSection";
import TechStackGrid from "@/components/TechStackGrid";
import ContributionHeatmap from "@/components/ContributionHeatmap";
import TechTimeline from "@/components/TechTimeline";
import LanguageDonut from "@/components/LanguageDonut";
import UniqueSignals from "@/components/UniqueSignals";
import ProjectCard from "@/components/ProjectCard";
import RevealWrapper from "@/components/RevealWrapper";
import { fallbackStory } from "@/services/ai.service";
import type { GeneratedStory, ProcessedGitHubData } from "@/types";

interface PageProps {
  params: Promise<{ username: string }>;
}

type LoadResult =
  | { status: "not-found" }
  | { status: "error" }
  | { status: "ok"; github: ProcessedGitHubData; story: GeneratedStory };

/** Build an absolute origin for internal API calls during server rendering. */
async function getBaseUrl(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function loadStory(username: string): Promise<LoadResult> {
  try {
    const base = await getBaseUrl();
    const [githubRes, storyRes] = await Promise.all([
      fetch(`${base}/api/github?username=${encodeURIComponent(username)}`, {
        cache: "no-store",
      }),
      fetch(`${base}/api/story`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username }),
        cache: "no-store",
      }),
    ]);

    if (githubRes.status === 404 || storyRes.status === 404) {
      return { status: "not-found" };
    }
    if (!githubRes.ok) {
      return { status: "error" };
    }

    const github = (await githubRes.json()) as ProcessedGitHubData;
    // If AI generation failed (e.g. no API key), fall back to a local story
    // so the page still renders fully.
    const story = storyRes.ok
      ? ((await storyRes.json()) as GeneratedStory)
      : fallbackStory(github);

    return { status: "ok", github, story };
  } catch {
    return { status: "error" };
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username}`,
    description: `The AI-generated developer story for GitHub user @${username}.`,
  };
}

/** A titled, scroll-revealed content section. */
function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="rule" />
      <RevealWrapper>
        <section className="py-16 sm:py-20">
          <span className="eyebrow">{label}</span>
          {children}
        </section>
      </RevealWrapper>
    </>
  );
}

export default async function StoryPage({ params }: PageProps) {
  const { username } = await params;
  const result = await loadStory(username);

  if (result.status === "not-found") {
    return <NotFoundState username={username} />;
  }
  if (result.status === "error") {
    return <ErrorState username={username} />;
  }

  const { github, story } = result;

  return (
    <>
      <Navbar sticky minimal />

      <main className="relative flex-1">
        <div
          className="dotgrid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div
          className="grain pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-shell px-6 sm:px-8 lg:px-12">
          <StoryHero data={github} story={story} />

          <div className="rule" />
          <RevealWrapper>
            <DeveloperStory narrative={story.narrative} />
          </RevealWrapper>

          <Section label="Builder Profile">
            <BuilderRadar profile={github.builderProfile} />
          </Section>

          <Section label="Core Strengths">
            <StrengthsSection strengths={story.strengths} />
          </Section>

          <Section label="Tech Stack">
            <TechStackGrid techStack={github.techStack} />
          </Section>

          <Section label="Contribution Rhythm">
            <ContributionHeatmap patterns={github.contributionPatterns} />
          </Section>

          <Section label="Tech Evolution">
            <TechTimeline techEvolution={github.techEvolution} />
          </Section>

          <Section label="Languages">
            <LanguageDonut languageDistribution={github.languageDistribution} />
          </Section>

          <Section label="Unique Signals">
            <UniqueSignals signals={story.uniqueSignals} />
          </Section>

          <Section label="Signature Projects">
            {github.topRepos.length > 0 ? (
              <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                {github.topRepos.map((repo, index) => (
                  <ProjectCard key={repo.id} repo={repo} index={index} />
                ))}
              </div>
            ) : (
              <p className="mt-8 font-mono text-sm text-text-muted">
                No public repositories to feature.
              </p>
            )}
          </Section>
        </div>

        <StoryFooter />
      </main>
    </>
  );
}

/** Footer shown at the end of every story. */
function StoryFooter() {
  return (
    <footer className="relative border-t border-border">
      <div className="mx-auto max-w-shell px-6 py-16 sm:px-8 sm:py-20 lg:px-12">
        <h2 className="font-display text-4xl text-text-primary sm:text-5xl">
          Write yours <span className="italic text-amber">next.</span>
        </h2>
        <Link
          href="/"
          className="ul-link mt-5 inline-block font-mono text-sm text-text-muted transition-colors hover:text-amber"
        >
          ← Generate another story
        </Link>

        <div className="rule mt-12" />

        <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Wordmark size="sm" />
            <span className="eyebrow">Built by Het · Open Source</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="eyebrow">MIT</span>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer noopener"
              className="eyebrow ul-link transition-colors hover:text-amber"
            >
              GitHub
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer noopener"
              className="eyebrow ul-link transition-colors hover:text-amber"
            >
              X / Twitter
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span className="eyebrow text-text-muted2">
            Issue No. 01 · Pragmatic Builders
          </span>
          <span className="eyebrow text-text-muted2">End — pp. 06</span>
        </div>
      </div>
    </footer>
  );
}

/** Shown when the GitHub user does not exist. */
function NotFoundState({ username }: { username: string }) {
  return (
    <>
      <Navbar minimal />
      <main className="relative flex flex-1 items-center overflow-hidden">
        <div
          className="dotgrid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div
          className="grain pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative mx-auto w-full max-w-2xl px-6 py-28 text-center sm:py-36">
          <span className="eyebrow">Error 404 — Not Found</span>
          <h1
            className="mt-7 font-display leading-[1.05] text-text-primary"
            style={{ fontSize: "clamp(40px, 7vw, 72px)" }}
          >
            No story found for{" "}
            <span className="italic text-amber">@{username}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-text-muted">
            This GitHub user doesn&apos;t exist or has no public activity.
          </p>
          <Link
            href="/"
            className="mt-9 inline-block rounded-xl border border-border bg-bg-secondary px-6 py-3 font-mono text-sm text-text-primary transition-colors hover:border-amber/50 hover:text-amber"
          >
            ← Back to GitStory
          </Link>
        </div>
      </main>
    </>
  );
}

/** Shown when something unexpected fails while loading a story. */
function ErrorState({ username }: { username: string }) {
  return (
    <>
      <Navbar minimal />
      <main className="relative flex flex-1 items-center overflow-hidden">
        <div
          className="dotgrid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div
          className="grain pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative mx-auto w-full max-w-2xl px-6 py-28 text-center sm:py-36">
          <span className="eyebrow">Error — Something Broke</span>
          <h1
            className="mt-7 font-display leading-[1.05] text-text-primary"
            style={{ fontSize: "clamp(40px, 7vw, 72px)" }}
          >
            Couldn&apos;t write{" "}
            <span className="italic text-amber">@{username}</span>&apos;s story
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-text-muted">
            We hit a snag reaching GitHub or the AI service. Please try again in
            a moment.
          </p>
          <Link
            href="/"
            className="mt-9 inline-block rounded-xl border border-border bg-bg-secondary px-6 py-3 font-mono text-sm text-text-primary transition-colors hover:border-amber/50 hover:text-amber"
          >
            ← Back to GitStory
          </Link>
        </div>
      </main>
    </>
  );
}
