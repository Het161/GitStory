/** Unusual / standout GitHub signals, rendered as bordered cards. */
export default function UniqueSignals({ signals }: { signals: string[] }) {
  if (signals.length === 0) {
    return (
      <p className="mt-8 font-mono text-sm text-text-muted">
        No unusual signals stood out on this profile.
      </p>
    );
  }

  return (
    <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
      {signals.map((signal, index) => (
        <div
          key={index}
          className="flex gap-3 rounded-xl border border-border bg-bg-secondary p-5"
        >
          <span className="font-mono text-base leading-none text-amber">↳</span>
          <span className="text-[15px] leading-relaxed text-text-primary/85">
            {signal}
          </span>
        </div>
      ))}
    </div>
  );
}
