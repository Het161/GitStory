import { padIndex } from "@/lib/utils";

/** Vertical list of technical strengths with amber numbered prefixes. */
export default function StrengthsSection({
  strengths,
}: {
  strengths: string[];
}) {
  if (strengths.length === 0) {
    return (
      <p className="mt-8 font-mono text-sm text-text-muted">
        No distinct strengths surfaced from this profile.
      </p>
    );
  }

  return (
    <ol className="mt-10 max-w-3xl">
      {strengths.map((strength, index) => (
        <li
          key={index}
          className="flex gap-5 border-b border-border py-5 first:pt-0 last:border-0 last:pb-0"
        >
          <span className="font-mono text-sm tabular-nums text-amber">
            {padIndex(index + 1)}
          </span>
          <span className="text-[17px] leading-relaxed text-text-primary/90">
            {strength}
          </span>
        </li>
      ))}
    </ol>
  );
}
