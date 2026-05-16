import { formatNumber, languageColor, padIndex } from "@/lib/utils";
import type { GitHubRepo } from "@/types";

interface ProjectCardProps {
  repo: GitHubRepo;
  index: number;
}

/** A single signature-project card linking to the repo on GitHub. */
export default function ProjectCard({ repo, index }: ProjectCardProps) {
  return (
    <a
      href={repo.html_url}
      target="_blank"
      rel="noreferrer noopener"
      className="project-card group flex h-full flex-col rounded-xl border border-border bg-bg-secondary p-6 sm:p-7"
    >
      <div className="flex items-start justify-between">
        <span className="eyebrow">Repo {padIndex(index + 1)}</span>
        <span className="proj-arrow font-mono text-lg text-text-muted">↗</span>
      </div>

      <h3 className="mt-5 break-words font-display text-2xl leading-tight text-text-primary sm:text-3xl">
        {repo.name}
      </h3>

      <p className="mt-3 flex-1 text-[14px] leading-relaxed text-text-muted">
        {repo.description ?? "No description provided."}
      </p>

      <div className="rule mt-6" />

      <div className="mt-4 flex items-center gap-4">
        <span className="flex items-center gap-2 font-mono text-xs text-text-muted">
          <span
            className="lang-dot"
            style={{ backgroundColor: languageColor(repo.language) }}
          />
          {repo.language ?? "Unknown"}
        </span>
        <span className="font-mono text-xs text-text-muted">
          ★ {formatNumber(repo.stargazers_count)}
        </span>
      </div>
    </a>
  );
}
