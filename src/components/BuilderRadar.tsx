import type { BuilderProfile } from "@/types";

const SIZE = 300;
const CENTER = SIZE / 2;
const MAX_R = 88;
const LABEL_R = 116;

const AXES = [
  { key: "shipperScore", label: "Shipper", angle: -90 },
  { key: "explorerScore", label: "Explorer", angle: 0 },
  { key: "collaboratorScore", label: "Collaborator", angle: 90 },
  { key: "openSourceScore", label: "Open Source", angle: 180 },
] as const;

function polar(angleDeg: number, radius: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [CENTER + radius * Math.cos(a), CENTER + radius * Math.sin(a)];
}

/** Closed path through all four axes at a given radius. */
function ringPath(radius: number): string {
  return (
    AXES.map((axis, i) => {
      const [x, y] = polar(axis.angle, radius);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ") + " Z"
  );
}

/** Pure-SVG radar chart of the four builder scores. */
export default function BuilderRadar({ profile }: { profile: BuilderProfile }) {
  const dataPath =
    AXES.map((axis, i) => {
      const [x, y] = polar(axis.angle, MAX_R * (profile[axis.key] / 100));
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ") + " Z";

  return (
    <div className="mt-10 flex flex-col items-center gap-8 sm:flex-row sm:gap-14">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width="300"
        height="300"
        className="w-full max-w-[300px] shrink-0"
        role="img"
        aria-label="Builder profile radar chart"
      >
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <path
            key={r}
            d={ringPath(MAX_R * r)}
            fill="none"
            stroke="var(--border)"
            strokeWidth={1}
          />
        ))}

        {AXES.map((axis) => {
          const [x, y] = polar(axis.angle, MAX_R);
          return (
            <line
              key={axis.key}
              x1={CENTER}
              y1={CENTER}
              x2={x}
              y2={y}
              stroke="var(--border)"
              strokeWidth={1}
            />
          );
        })}

        <path
          d={dataPath}
          fill="rgb(var(--amber) / 0.18)"
          stroke="rgb(var(--amber))"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {AXES.map((axis) => {
          const [x, y] = polar(axis.angle, MAX_R * (profile[axis.key] / 100));
          return (
            <circle
              key={axis.key}
              cx={x}
              cy={y}
              r={3.5}
              fill="rgb(var(--amber))"
            />
          );
        })}

        {AXES.map((axis) => {
          const [x, y] = polar(axis.angle, LABEL_R);
          const anchor =
            axis.angle === 0 ? "start" : axis.angle === 180 ? "end" : "middle";
          return (
            <text
              key={axis.key}
              x={x}
              y={y}
              textAnchor={anchor}
              dominantBaseline="middle"
              className="fill-text-muted font-mono"
              style={{ fontSize: "9.5px", letterSpacing: "0.12em" }}
            >
              <tspan>{axis.label.toUpperCase()}</tspan>
              <tspan
                x={x}
                dy="14"
                className="fill-amber"
                style={{ fontSize: "13px", letterSpacing: "0.04em" }}
              >
                {profile[axis.key]}
              </tspan>
            </text>
          );
        })}
      </svg>

      <div className="w-full">
        <div className="eyebrow">Specialization</div>
        <div className="mt-1 font-display text-2xl text-text-primary sm:text-3xl">
          {profile.specialization}
        </div>
        <div className="eyebrow mt-6">Primary Domain</div>
        <div className="mt-1 font-display text-2xl italic text-amber sm:text-3xl">
          {profile.primaryDomain}
        </div>
      </div>
    </div>
  );
}
