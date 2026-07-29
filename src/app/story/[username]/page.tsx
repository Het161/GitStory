import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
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
import RefreshStoryButton from "@/components/RefreshStoryButton";
import { canRefresh, loadStory, recordView } from "@/lib/story-cache";
import { normalizeUsername } from "@/lib/username";
import { openingLine, timeAgo } from "@/lib/utils";

interface PageProps {
  params: Promise<{ username: string }>;
}

/**
 * Deduplicated per request so `generateMetadata` and the page body share one
 * generation — otherwise a cache miss would write the story twice.
 */
const getStory = cache((username: string) => loadStory(username));

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username } = await params;
  const handle = normalizeUsername(username);
  const result = await getStory(handle);

  if (result.status !== "ok") {
    return {
      title: { absolute: `No story for @${handle} — GitStory` },
      description: `GitStory couldn't find a developer story for @${handle}.`,
      robots: { index: false },
    };
  }

  const title = `The ${result.github.user.login} Issue — GitStory`;
  const description = openingLine(result.story.narrative);
  const url = `/story/${handle}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "profile" },
    twitter: { card: "summary_large_image", title, description },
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
  const handle = normalizeUsername(username);
  const result = await getStory(handle);

  if (result.status === "not-found") {
    return <NotFoundState username={handle} />;
  }
  if (result.status !== "ok") {
    return <ErrorState username={handle} />;
  }

  const { github, story, generatedAt } = result;

  // Counted after the response is streamed, so the write never blocks render.
  recordView(handle);

  const hasTechStack = Object.values(github.techStack).some(
    (list) => list.length > 0,
  );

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
          <StoryHero
            data={github}
            story={story}
            byline={
              <RefreshStoryButton
                username={handle}
                generatedAgo={timeAgo(generatedAt)}
                refreshable={canRefresh(generatedAt)}
              />
            }
          />

          <div className="rule" />
          <RevealWrapper>
            <DeveloperStory narrative={story.narrative} />
          </RevealWrapper>

          <Section label="Builder Profile">
            <BuilderRadar profile={github.builderProfile} />
          </Section>

          {story.strengths.length > 0 && (
            <Section label="Core Strengths">
              <StrengthsSection strengths={story.strengths} />
            </Section>
          )}

          {hasTechStack && (
            <Section label="Tech Stack">
              <TechStackGrid techStack={github.techStack} />
            </Section>
          )}

          {github.contributionPatterns.weeklyCalendar.length > 0 && (
            <Section label="Contribution Rhythm">
              <ContributionHeatmap patterns={github.contributionPatterns} />
            </Section>
          )}

          {github.techEvolution.length > 0 && (
            <Section label="Tech Evolution">
              <TechTimeline techEvolution={github.techEvolution} />
            </Section>
          )}

          {Object.keys(github.languageDistribution).length > 0 && (
            <Section label="Languages">
              <LanguageDonut
                languageDistribution={github.languageDistribution}
              />
            </Section>
          )}

          {story.uniqueSignals.length > 0 && (
            <Section label="Unique Signals">
              <UniqueSignals signals={story.uniqueSignals} />
            </Section>
          )}

          {github.topRepos.length > 0 && (
            <Section label="Signature Projects">
              <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                {github.topRepos.map((repo, index) => (
                  <ProjectCard key={repo.id} repo={repo} index={index} />
                ))}
              </div>
            </Section>
          )}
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
