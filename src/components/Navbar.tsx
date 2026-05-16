import Link from "next/link";
import Wordmark from "@/components/Wordmark";
import ThemeToggle from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

function GitHubMark() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="18"
      height="18"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

interface NavbarProps {
  /** Pin the navbar to the top of the viewport. */
  sticky?: boolean;
  /** Hide the text nav links (used on the story page). */
  minimal?: boolean;
}

/** Top navigation bar. */
export default function Navbar({ sticky = false, minimal = false }: NavbarProps) {
  return (
    <header
      className={cn(
        "z-50 w-full border-b border-border bg-bg-primary/85 backdrop-blur-md",
        sticky && "sticky top-0",
      )}
    >
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between px-6 sm:px-8 lg:px-12">
        <Link href="/" aria-label="GitStory home" className="shrink-0">
          <Wordmark size="sm" />
        </Link>
        <nav className="flex items-center gap-5 sm:gap-7">
          {!minimal && (
            <>
              <Link
                href="/#manifesto"
                className="eyebrow ul-link transition-colors hover:text-text-primary"
              >
                Manifesto
              </Link>
              <Link
                href="/#examples"
                className="eyebrow ul-link hidden transition-colors hover:text-text-primary sm:inline-block"
              >
                Examples
              </Link>
            </>
          )}
          <ThemeToggle />
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="GitHub"
            className="text-text-muted transition-colors hover:text-text-primary"
          >
            <GitHubMark />
          </a>
        </nav>
      </div>
    </header>
  );
}
