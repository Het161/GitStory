/** Skeleton shown while a developer story is being generated. */
export default function Loading() {
  return (
    <>
      <div className="h-16 w-full border-b border-border" />

      <main className="relative flex-1">
        <div
          className="dotgrid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-shell px-6 sm:px-8 lg:px-12">
          {/* Hero skeleton */}
          <div className="animate-pulse pb-12 pt-16">
            <div className="flex items-center justify-between">
              <div className="h-3 w-32 rounded bg-bg-tertiary" />
              <div className="h-9 w-24 rounded-full bg-bg-tertiary" />
            </div>

            <div className="mt-12 flex flex-col gap-7 sm:flex-row sm:gap-9">
              <div className="h-28 w-28 shrink-0 rounded-full border border-amber/40 bg-bg-tertiary" />
              <div className="flex-1 space-y-4 pt-2">
                <div className="h-11 w-64 rounded bg-bg-tertiary" />
                <div className="h-4 w-32 rounded bg-bg-tertiary" />
                <div className="h-7 w-44 rounded-full bg-bg-tertiary" />
                <div className="h-6 w-56 rounded bg-bg-tertiary" />
              </div>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-3 bg-bg-secondary px-6 py-7">
                  <div className="mx-auto h-8 w-16 rounded bg-bg-tertiary" />
                  <div className="mx-auto h-2.5 w-20 rounded bg-bg-tertiary" />
                </div>
              ))}
            </div>
          </div>

          <div className="rule" />

          {/* Narrative skeleton */}
          <div className="animate-pulse py-16">
            <div className="h-2.5 w-40 rounded bg-bg-tertiary" />
            <div className="mt-8 space-y-3.5">
              {["100%", "97%", "92%", "99%", "70%", "88%"].map((width, i) => (
                <div
                  key={i}
                  className="h-4 rounded bg-bg-tertiary"
                  style={{ width }}
                />
              ))}
            </div>
          </div>

          <div className="rule" />

          {/* Timeline skeleton */}
          <div className="animate-pulse py-16">
            <div className="h-2.5 w-32 rounded bg-bg-tertiary" />
            <div className="relative mt-10 flex items-start">
              <div className="absolute left-0 right-0 top-[9px] h-px bg-border" />
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex w-[140px] flex-col items-center gap-3"
                >
                  <div className="h-[18px] w-[18px] rounded-full bg-bg-tertiary" />
                  <div className="h-5 w-16 rounded bg-bg-tertiary" />
                </div>
              ))}
            </div>
          </div>

          {/* Live loading indicator */}
          <div className="flex items-center gap-3 pb-24">
            <span className="h-2 w-2 animate-ping rounded-full bg-amber" />
            <span className="eyebrow text-amber">Generating story…</span>
          </div>
        </div>
      </main>
    </>
  );
}
