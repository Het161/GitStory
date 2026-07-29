import Link from "next/link";
import ShareButton from "@/components/ShareButton";
import PDFButtonWrapper from "@/components/PDFButtonWrapper";
import { formatNumber } from "@/lib/utils";
import type { GeneratedStory, ProcessedGitHubData } from "@/types";

/** Renders a tech-journey one-liner with amber arrows. */
function TechJourney({ value }: { value: string }) {
  const parts = value
    .split("→")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return <span className="text-text-primary">{value}</span>;
  }

  return (
    <span className="text-text-primary">
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {index > 0 && <span className="mx-2 text-amber">→</span>}
          {part}
        </span>
      ))}
    </span>
  );
}

interface StoryHeroProps {
  data: ProcessedGitHubData;
  story: GeneratedStory;
  /** Optional provenance line (age of the story, refresh control). */
  byline?: React.ReactNode;
}

/** Story page hero — avatar, identity, headline, personality tag, and key stats. */
export default function StoryHero({ data, story, byline }: StoryHeroProps) {
  const { user, totalStars } = data;

  const stats = [
    { label: "Public Repos", value: formatNumber(user.public_repos) },
    { label: "Followers", value: formatNumber(user.followers) },
    { label: "Total Stars", value: formatNumber(totalStars) },
  ];

  return (
    <section className="pb-14 pt-14 sm:pb-16 sm:pt-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href="/"
            className="eyebrow ul-link transition-colors hover:text-amber"
          >
            ← Another story
          </Link>
          {byline}
        </div>
        <div className="flex items-center gap-3">
          <PDFButtonWrapper story={story} data={data} />
          <ShareButton />
        </div>
      </div>

      <div className="mt-12 flex flex-col items-start gap-7 sm:flex-row sm:gap-9">
        <div className="shrink-0 rounded-full border border-amber/60 p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user.avatar_url}
            alt={`${user.name ?? user.login} on GitHub`}
            width={104}
            height={104}
            className="h-24 w-24 rounded-full object-cover"
          />
        </div>

        <div className="min-w-0">
          <h1 className="font-display text-5xl leading-[1.05] text-text-primary sm:text-6xl">
            {user.name ?? user.login}
          </h1>
          <p className="mt-2 font-mono text-sm text-amber">@{user.login}</p>

          {story.headline && (
            <p className="mt-4 max-w-2xl font-display text-2xl leading-snug text-text-primary/85 sm:text-[28px]">
              {story.headline}
            </p>
          )}

          <div className="mt-5">
            <span className="chip-personality inline-block rounded-full px-3.5 py-1.5 font-mono text-[0.7rem] uppercase tracking-[0.18em]">
              {story.personalityTag}
            </span>
          </div>

          <p className="mt-4 font-display text-xl sm:text-2xl">
            <TechJourney value={story.techJourney} />
          </p>

          {(user.location || user.bio) && (
            <div className="mt-5 max-w-xl space-y-1.5">
              {user.location && (
                <p className="font-mono text-sm text-text-muted">
                  <span className="text-text-muted2">Based in </span>
                  {user.location}
                </p>
              )}
              {user.bio && (
                <p className="text-[15px] leading-relaxed text-text-primary/75">
                  {user.bio}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-12 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-bg-secondary px-3 py-6 text-center sm:px-6"
          >
            <div className="font-display text-3xl text-text-primary sm:text-4xl">
              {stat.value}
            </div>
            <div className="eyebrow mt-2">{stat.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
