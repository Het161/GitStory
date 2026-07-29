import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import UsernameForm from "@/components/UsernameForm";
import StoriesCount from "@/components/StoriesCount";

/** Re-read the story count at most every 5 minutes. */
export const revalidate = 300;

export default function LandingPage() {
  return (
    <>
      <Navbar sticky />

      <main className="relative flex-1 overflow-hidden">
        <div
          className="dotgrid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div
          className="grain pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        <section
          id="manifesto"
          className="relative mx-auto max-w-shell scroll-mt-20 px-6 pb-24 pt-20 sm:px-8 sm:pt-28 lg:px-12"
        >
          {/* Editorial eyebrow row */}
          <div className="flex items-center justify-between gap-4">
            <span className="eyebrow">Issue No. 01</span>
            <span className="eyebrow text-text-muted2">Pragmatic Builders</span>
          </div>
          <div className="rule mt-5" />

          {/* Display heading */}
          <h1
            className="mt-12 font-display leading-[0.92] tracking-[-0.01em] text-text-primary"
            style={{ fontSize: "clamp(72px, 11vw, 120px)" }}
          >
            <span className="block">Your GitHub.</span>
            <span className="block">
              Your <span className="italic text-amber">Story</span>
              <span className="caret" />
            </span>
          </h1>

          {/* Subheading */}
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-text-muted">
            Type any GitHub username and watch AI turn your commits into a
            developer narrative.
          </p>

          {/* Input + example chips */}
          <div className="mt-9 max-w-xl">
            <UsernameForm />
          </div>

          {/* Bottom strip */}
          <div className="mt-24 sm:mt-32">
            <div className="rule" />
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Suspense fallback={null}>
                <StoriesCount className="eyebrow text-text-muted" />
              </Suspense>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
