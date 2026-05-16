import type { CSSProperties, SVGProps } from "react";

/* ============================================================ *
 * GitStory Wordmark — the brand mark + logotype.
 *
 * The icon is a stylized letter "G" whose crossbar becomes a
 * git branch (crossbar -> junction node -> branch line -> commit).
 *
 * Colors come from theme CSS variables, so the mark adapts to
 * dark/light automatically. Pass `theme` to force a specific
 * theme for this instance (scopes the variables via data-theme).
 * ============================================================ */

export type WordmarkVariant = "horizontal" | "stacked" | "icon";
export type WordmarkTheme = "dark" | "light";
export type WordmarkSize = "sm" | "md" | "lg";

export interface WordmarkProps {
  variant?: WordmarkVariant;
  /** Force a theme for this instance. Omit to follow the global theme. */
  theme?: WordmarkTheme;
  size?: WordmarkSize;
  className?: string;
}

/* ---- Size scale --------------------------------------------------- */

interface SizeSpec {
  iconSize: number;
  fontSize: number;
  storySize: number;
}

const sizes: Record<WordmarkSize, SizeSpec> = {
  sm: { iconSize: 22, fontSize: 16, storySize: 18 }, // navbar
  md: { iconSize: 36, fontSize: 28, storySize: 30 }, // hero
  lg: { iconSize: 64, fontSize: 52, storySize: 56 }, // splash / OG
};

/* ---- Theme colors (CSS variables from globals.css) ---------------- */

const markColor = {
  text: "rgb(var(--text-primary))",
  amber: "rgb(var(--amber))",
  amberDark: "rgb(var(--amber2))",
  bg: "rgb(var(--bg-tertiary))",
  muted: "rgb(var(--text-muted))",
  divider: "rgb(var(--text-primary) / 0.07)",
};

/* ---- Fonts (CSS variables from layout.tsx, with fallbacks) -------- */

const fontDisplay: CSSProperties = {
  fontFamily: 'var(--font-display, "Instrument Serif", Georgia, serif)',
};
const fontSans: CSSProperties = {
  fontFamily: 'var(--font-sans, "Geist", ui-sans-serif, sans-serif)',
};
const fontMono: CSSProperties = {
  fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)',
};

/* ============================================================ *
 * G-branch mark geometry.
 *
 * Defined ONCE in a fixed 64-unit design space. The <svg> is sized
 * in px via the `iconSize` prop, so every proportion (stroke widths,
 * radii, positions) scales uniformly with `size` — nothing is
 * hardcoded per size.
 * ============================================================ */

const VIEWBOX = 64;

/** Letter "G" circle. */
const G = { cx: 26, cy: 33, r: 17 };
/** Arc opens at ~2 o'clock and sweeps counter-clockwise to 3 o'clock. */
const ARC_START_ANGLE_DEG = -60;
const CROSSBAR_LENGTH = 9;
const BRANCH_LENGTH = 17;

const arcStartX = G.cx + G.r * Math.cos((ARC_START_ANGLE_DEG * Math.PI) / 180);
const arcStartY = G.cy + G.r * Math.sin((ARC_START_ANGLE_DEG * Math.PI) / 180);
const arcEndX = G.cx + G.r; // 3 o'clock
const junctionX = arcEndX + CROSSBAR_LENGTH;
const commitY = G.cy - BRANCH_LENGTH;

/** Large-arc, counter-clockwise — leaves a gap on the right for the crossbar. */
const arcPath = `M ${arcStartX} ${arcStartY} A ${G.r} ${G.r} 0 1 0 ${arcEndX} ${G.cy}`;

/** Strokes & radii as ratios of the design space. */
const stroke = {
  g: VIEWBOX * 0.088,
  branch: VIEWBOX * 0.078,
  commit: VIEWBOX * 0.047,
};
const radius = {
  node: VIEWBOX * 0.072,
  innerDot: VIEWBOX * 0.03,
  commit: VIEWBOX * 0.058,
  corner: VIEWBOX * 0.22,
};

interface GBranchMarkProps {
  iconSize: number;
  /** Render the rounded-square background (icon / favicon use). */
  framed: boolean;
}

/** The standalone G-branch SVG mark. */
function GBranchMark({ iconSize, framed }: GBranchMarkProps) {
  const svgAttrs: SVGProps<SVGSVGElement> = {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
  };

  return (
    <svg
      {...svgAttrs}
      width={iconSize}
      height={iconSize}
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      role="img"
      aria-label="GitStory logo"
    >
      {framed && (
        <rect
          width={VIEWBOX}
          height={VIEWBOX}
          rx={radius.corner}
          fill={markColor.bg}
        />
      )}

      {/* Letter "G" — open arc, text color */}
      <path
        d={arcPath}
        stroke={markColor.text}
        strokeWidth={stroke.g}
        strokeLinecap="round"
      />

      {/* Crossbar — the branch trunk, darker amber */}
      <line
        x1={arcEndX}
        y1={G.cy}
        x2={junctionX}
        y2={G.cy}
        stroke={markColor.amberDark}
        strokeWidth={stroke.branch}
        strokeLinecap="round"
      />

      {/* Branch line — vertical, going up, amber */}
      <line
        x1={junctionX}
        y1={G.cy}
        x2={junctionX}
        y2={commitY}
        stroke={markColor.amber}
        strokeWidth={stroke.branch}
        strokeLinecap="round"
      />

      {/* Top commit — open amber circle */}
      <circle
        cx={junctionX}
        cy={commitY}
        r={radius.commit}
        fill="none"
        stroke={markColor.amber}
        strokeWidth={stroke.commit}
      />

      {/* Junction node — filled amber */}
      <circle cx={junctionX} cy={G.cy} r={radius.node} fill={markColor.amber} />

      {/* Inner dot — background color, creates the donut effect */}
      <circle
        cx={junctionX}
        cy={G.cy}
        r={radius.innerDot}
        fill={markColor.bg}
      />
    </svg>
  );
}

/* ============================================================ *
 * Wordmark
 * ============================================================ */

/**
 * GitStory brand mark + logotype.
 *
 * @example
 * // Navbar
 * <Wordmark size="sm" />
 *
 * // Hero / landing
 * <Wordmark size="md" />
 *
 * // Light background (emails, docs)
 * <Wordmark theme="light" size="md" />
 *
 * // Stacked (splash screen)
 * <Wordmark variant="stacked" size="lg" />
 *
 * // App icon
 * <Wordmark variant="icon" size="md" />
 */
export function Wordmark({
  variant = "horizontal",
  theme,
  size = "md",
  className,
}: WordmarkProps) {
  const { iconSize, fontSize, storySize } = sizes[size];

  /* ---- icon: G-mark only, framed in a rounded square ---- */
  if (variant === "icon") {
    return (
      <span
        className={className}
        data-theme={theme}
        style={{ display: "inline-flex" }}
      >
        <GBranchMark iconSize={iconSize} framed />
      </span>
    );
  }

  // "Git" + "Story" logotype — decorative (the SVG carries the a11y label).
  const gitWord: CSSProperties = {
    ...fontSans,
    fontWeight: 600,
    fontSize,
    lineHeight: 1,
    letterSpacing: "-0.01em",
    color: markColor.text,
  };
  const storyWord: CSSProperties = {
    ...fontDisplay,
    fontStyle: "italic",
    fontSize: storySize,
    lineHeight: 1,
    color: markColor.amber,
  };

  /* ---- stacked: icon / Git / Story / rule / tagline ---- */
  if (variant === "stacked") {
    return (
      <span
        className={className}
        data-theme={theme}
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          gap: iconSize * 0.2,
        }}
      >
        <GBranchMark iconSize={iconSize} framed={false} />

        <span
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <span style={gitWord} aria-hidden>
            Git
          </span>
          <span style={storyWord} aria-hidden>
            Story
          </span>
        </span>

        <span
          aria-hidden
          style={{
            width: iconSize * 1.7,
            height: Math.max(1, iconSize * 0.025),
            background: markColor.amberDark,
            borderRadius: 99,
          }}
        />

        <span
          aria-hidden
          style={{
            ...fontMono,
            fontSize: fontSize * 0.32,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: markColor.muted,
          }}
        >
          Developer Stories
        </span>
      </span>
    );
  }

  /* ---- horizontal (default): icon | divider | GitStory ---- */
  return (
    <span
      className={className}
      data-theme={theme}
      style={{ display: "inline-flex", alignItems: "center", gap: iconSize * 0.26 }}
    >
      <GBranchMark iconSize={iconSize} framed={false} />

      {/* Subtle vertical divider (~7% opacity) */}
      <span
        aria-hidden
        style={{
          width: Math.max(1, iconSize * 0.05),
          height: fontSize * 0.95,
          background: markColor.divider,
          borderRadius: 99,
        }}
      />

      <span style={{ display: "inline-flex", alignItems: "baseline" }}>
        <span style={gitWord} aria-hidden>
          Git
        </span>
        <span style={{ ...storyWord, marginLeft: "0.04em" }} aria-hidden>
          Story
        </span>
      </span>
    </span>
  );
}

export default Wordmark;
