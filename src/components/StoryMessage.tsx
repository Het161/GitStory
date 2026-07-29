import Link from "next/link";
import Navbar from "@/components/Navbar";
import UsernameForm from "@/components/UsernameForm";

interface StoryMessageProps {
  eyebrow: string;
  title: React.ReactNode;
  body: string;
  /** Show the username input so the reader can search again in place. */
  showSearch?: boolean;
}

/**
 * Full-page editorial message used for every state where a story can't be
 * shown — unknown user, invalid handle, rate limit, unexpected failure.
 */
export default function StoryMessage({
  eyebrow,
  title,
  body,
  showSearch = false,
}: StoryMessageProps) {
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
        <div className="relative mx-auto w-full max-w-2xl px-6 py-24 text-center sm:py-32">
          <span className="eyebrow">{eyebrow}</span>
          <h1
            className="mt-7 font-display leading-[1.05] text-text-primary"
            style={{ fontSize: "clamp(40px, 7vw, 72px)" }}
          >
            {title}
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-text-muted">
            {body}
          </p>

          {showSearch ? (
            <div className="mx-auto mt-10 max-w-xl text-left">
              <UsernameForm />
            </div>
          ) : (
            <Link
              href="/"
              className="mt-9 inline-block rounded-xl border border-border bg-bg-secondary px-6 py-3 font-mono text-sm text-text-primary transition-colors hover:border-amber/50 hover:text-amber"
            >
              ← Back to GitStory
            </Link>
          )}
        </div>
      </main>
    </>
  );
}
