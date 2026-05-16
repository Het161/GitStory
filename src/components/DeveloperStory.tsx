/** The AI-written narrative section — three paragraphs with an accent bar. */
export default function DeveloperStory({ narrative }: { narrative: string }) {
  const paragraphs = narrative
    .split(/\n\n+/)
    .map((para) => para.trim())
    .filter(Boolean);

  return (
    <section className="py-16 sm:py-20">
      <span className="eyebrow">Developer Story</span>

      <div className="mt-8 flex gap-6 sm:gap-10">
        <div className="accent-bar shrink-0 rounded-full" aria-hidden="true" />

        <div className="relative min-w-0">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-2 -top-12 select-none font-display leading-none text-amber"
            style={{ fontSize: "120px", opacity: 0.15 }}
          >
            &ldquo;
          </span>

          <div className="relative space-y-6">
            {paragraphs.length > 0 ? (
              paragraphs.map((para, index) => (
                <p
                  key={index}
                  className="text-[17px] leading-[1.75] text-text-primary/85"
                >
                  {para}
                </p>
              ))
            ) : (
              <p className="text-[17px] leading-[1.75] text-text-muted">
                No developer story is available for this profile yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
