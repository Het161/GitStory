import type { TechCategory, TechStackProfile } from "@/types";

const CATEGORIES: Array<{ key: TechCategory; label: string }> = [
  { key: "frameworks", label: "Frameworks" },
  { key: "databases", label: "Databases" },
  { key: "stateManagement", label: "State" },
  { key: "uiLibraries", label: "UI Libraries" },
  { key: "testing", label: "Testing" },
  { key: "devops", label: "DevOps" },
  { key: "auth", label: "Auth" },
  { key: "payments", label: "Payments" },
  { key: "ai", label: "AI" },
];

/** Detected tech stack, grouped into labelled chip clusters. */
export default function TechStackGrid({
  techStack,
}: {
  techStack: TechStackProfile;
}) {
  const groups = CATEGORIES.filter((c) => techStack[c.key].length > 0);

  if (groups.length === 0) {
    return (
      <p className="mt-8 font-mono text-sm text-text-muted">
        No tech stack could be detected from manifest files.
      </p>
    );
  }

  return (
    <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((group) => (
        <div key={group.key}>
          <span className="eyebrow">{group.label}</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {techStack[group.key].map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-border bg-bg-secondary px-3 py-1 font-mono text-xs text-text-primary"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
