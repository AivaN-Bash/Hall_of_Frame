import * as React from "react";
import { Link } from "react-router-dom";
import { TextGradient } from "@/components/ui/text-gradient";

/**
 * HelixRibbonHero — ported from /refs/helix-ribbon-hero.tsx.
 * Preserves the scroll story, 3D helix ribbon, and closing grid while
 * wiring projects/count/settings from the API and optionally hiding the built-in nav.
 */

export type HelixProject = {
  /** Poster/artwork URL, about 3:2. */
  src: string;
  /** Caption under the card in the closing grid. */
  title: string;
  /** Route path (e.g. /entry/dark) for clicking a closing-grid card. */
  href?: string;
  /** Entry accent colour for caption & RetroGrid highlight. */
  accent?: string;
  /** Authentic multi-stop CSS gradient based on the show/film/game palette. */
  gradient?: string;
  /** 1-based rank badge shown in the Top 6 closing grid. */
  rank?: number;
  /** Optional rating (0–10) shown beside the rank badge. */
  rating?: number | null;
  /** Short slate metadata (e.g. "SERIES · 2017") shown in the header. */
  meta?: string;
  /** Tier letter (S / A / B / C) shown beside the REEL pill. */
  tier?: string;
};

export interface HelixRibbonHeroProps {
  /** Stage height. Must be a definite length. */
  height?: string;
  /** Screen heights of scroll the story takes. */
  screens?: number;
  /** First line of the headline. */
  greeting?: string;
  /** Second line, set under the first. */
  name?: string;
  portrait?: string;
  portraitAlt?: string;
  /** Entries to display: up to 12 ride the ribbon (cycled if < 12), first 6 fill closing grid. */
  projects?: HelixProject[];
  /** Show or hide built-in hero nav (hidden when using global Navbar). */
  showNav?: boolean;
  brand?: string;
  links?: { label: string; href: string }[];
  cta?: { label: string; href: string };
  /** Small label beside the headline. */
  count?: string;
  bio?: string;
  scrollHint?: string;
  /** Field colour. */
  background?: string;
  /** Type colour. */
  foreground?: string;
  autoPlay?: boolean;
  /** Google Fonts stylesheet, or null to bring your own Anton and Inter Tight. */
  fontHref?: string | null;
  className?: string;
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Anton&family=Inter+Tight:wght@500;600;700&display=swap";

function makeFallbackArt(index: number, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#111619"/>
        <stop offset="55%" stop-color="#1a2124"/>
        <stop offset="100%" stop-color="#090c0e"/>
      </linearGradient>
    </defs>
    <rect width="600" height="400" fill="url(#g)"/>
    <circle cx="${160 + (index * 47) % 240}" cy="${120 + (index * 31) % 150}" r="120" fill="#e0a82e" fill-opacity="0.16"/>
    <rect x="28" y="28" width="544" height="344" rx="16" fill="none" stroke="#8c6d23" stroke-opacity="0.45" stroke-width="1.5"/>
    <text x="48" y="340" fill="#e6e4dd" font-family="system-ui, sans-serif" font-weight="700" font-size="24" letter-spacing="2">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const FALLBACK_PORTRAIT = (() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" width="240" height="300">
    <defs>
      <linearGradient id="p" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1a2124"/>
        <stop offset="100%" stop-color="#111619"/>
      </linearGradient>
    </defs>
    <rect width="240" height="300" fill="url(#p)"/>
    <circle cx="120" cy="108" r="42" fill="#e0a82e" fill-opacity="0.4"/>
    <path d="M46 270c8-54 44-82 74-82s66 28 74 82" fill="#3d4a44" fill-opacity="0.6"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
})();

// #region motion
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

export const PHASE = {
  bio: [0, 0.06],
  split: [0.08, 0.36],
  helix: [0.02, 0.62],
  grid: [0.53, 0.63],
  gridStagger: 0.026,
  gridScroll: [0.8, 1],
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
};

export const HELIX = { perTurn: 7, slices: 4, pitch: 1.34, tiltZ: -17, tiltX: -9 };

export function headline(p: number) {
  const t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]));
  return { l1: t, l2: -t, gone: t >= 1 };
}

export function helix(p: number) {
  const t = seg(p, PHASE.helix[0], PHASE.helix[1]);
  return {
    rise: easeSine(t) * 0.35 + t * 0.65,
    spin: -0.85 * Math.PI + t * 2.1 * Math.PI,
    t,
  };
}

export function gridCard(p: number, i: number) {
  const a = PHASE.grid[0] + i * PHASE.gridStagger;
  return easeOut(seg(p, a, a + (PHASE.grid[1] - PHASE.grid[0])));
}

export function gridScroll(p: number) {
  return easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]));
}

export const AUTO = { play: 10000, hold: 2400, rewind: 3400, rest: 1600 };
export function autoProgress(ms: number) {
  const cycle = AUTO.play + AUTO.hold + AUTO.rewind + AUTO.rest;
  const m = ((ms % cycle) + cycle) % cycle;
  if (m < AUTO.play) return easeSine(m / AUTO.play);
  if (m < AUTO.play + AUTO.hold) return 1;
  if (m < AUTO.play + AUTO.hold + AUTO.rewind)
    return 1 - easeSine((m - AUTO.play - AUTO.hold) / AUTO.rewind);
  return 0;
}
// #endregion

const CSS = [
  ".hrh-root{position:relative;width:100%;isolation:isolate;--hrh-nav-h:64px}",
  "@media (min-width:768px){.hrh-root{--hrh-nav-h:74px}}",
  ".hrh-root img{max-width:none;display:block}",
  ".hrh-stage{position:sticky;top:var(--hrh-nav-h);overflow:hidden;color:var(--hrh-fg);background:radial-gradient(ellipse 74% 58% at 50% 42%,rgba(224,168,46,0.13) 0%,rgba(56,189,248,0.045) 40%,transparent 72%),var(--hrh-bg);--hrh-g:clamp(16px,2.2vw,32px);font-family:'Inter Tight',ui-sans-serif,system-ui,sans-serif}",
  ".hrh-grain{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:.055;background-image:radial-gradient(rgba(255,255,255,0.85) 0.7px,transparent 0.7px);background-size:4px 4px;mix-blend-mode:overlay}",
  ".hrh-topmeta{position:absolute;left:50%;top:clamp(16px,2.4vw,28px);transform:translateX(-50%);z-index:4;width:min(calc(100% - 2 * var(--hrh-g)),1152px);display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,0.1);pointer-events:none}",
  ".hrh-sticker{display:inline-flex;align-items:center;gap:6px;transform:rotate(-3deg);padding:5px 14px;border-radius:999px;background:var(--hof-accent-light);color:#090c0e;border:2px solid #090c0e;font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;box-shadow:3px 3px 0 rgba(0,0,0,0.8)}",
  ".hrh-issue{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:rgba(240,237,228,0.58);white-space:nowrap}",
  ".hrh-view{position:absolute;inset:0;perspective-origin:50% 50%;z-index:2}",
  ".hrh-scene{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-screw,.hrh-group{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-slice{position:absolute;left:0;top:0;transform-origin:0 0;background-repeat:no-repeat;backface-visibility:hidden}",
  ".hrh-line{position:absolute;left:0;top:0;white-space:nowrap;font-family:Anton,Impact,'Arial Narrow',sans-serif;font-weight:400;line-height:1;letter-spacing:.025em;text-transform:uppercase;filter:drop-shadow(0 6px 0 rgba(0,0,0,0.9)) drop-shadow(0 18px 36px rgba(0,0,0,0.72))}",
  ".hrh-ch{display:inline-block}",
  ".hrh-port{position:absolute;left:0;top:0;overflow:hidden;background:var(--hof-surface);border-radius:14px;border:2px solid rgba(255,255,255,0.22);box-shadow:0 18px 40px -10px rgba(0,0,0,0.9),0 0 28px -8px rgba(224,168,46,0.35)}",
  ".hrh-root:not([data-ready=true]) .hrh-view,.hrh-root:not([data-ready=true]) .hrh-count,.hrh-root:not([data-ready=true]) .hrh-fade{visibility:hidden}",
  ".hrh-root[data-ready=true] .hrh-ch{animation:hrh-rise .7s cubic-bezier(.2,.75,.2,1) both}",
  ".hrh-root[data-ready=true] .hrh-port{animation:hrh-port .8s cubic-bezier(.2,.75,.2,1) .32s both}",
  ".hrh-port img{width:100%;height:100%;object-fit:cover}",
  ".hrh-root[data-ready=true] .hrh-fade{animation:hrh-fade .7s ease-out .55s both}",
  ".hrh-nav{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;align-items:center;justify-content:space-between;padding:var(--hrh-g);padding-top:calc(var(--hrh-g) * .7);padding-bottom:calc(var(--hrh-g) * .7);background:var(--hrh-bg);font-size:13px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;line-height:1}",
  ".hrh-nav a{color:inherit;text-decoration:none}",
  ".hrh-nav a:hover{opacity:.7}",
  ".hrh-links{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:.7em;white-space:nowrap}",
  ".hrh-links span{opacity:.75}",
  ".hrh-foot{position:absolute;left:50%;bottom:clamp(18px,2.8vw,32px);transform:translateX(-50%);width:min(calc(100% - 2 * var(--hrh-g)),1152px);z-index:4;display:flex;align-items:flex-end;justify-content:space-between;gap:20px}",
  ".hrh-bio{margin:0;max-width:28em;padding-left:14px;border-left:3px solid var(--hof-accent-light);font-size:clamp(13.5px,1.2vw,17px);font-weight:600;line-height:1.38;letter-spacing:-0.01em;color:#e8e5dc}",
  ".hrh-scroll-cta{display:inline-flex;align-items:center;gap:10px;padding:8px 10px 8px 16px;border-radius:999px;border:1.5px solid rgba(224,168,46,0.55);background:rgba(14,19,24,0.82);backdrop-filter:blur(10px);color:#f7f5ee;font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;cursor:pointer;box-shadow:0 10px 28px -8px rgba(0,0,0,0.85),0 0 22px -6px rgba(224,168,46,0.32);transition:transform .25s cubic-bezier(.22,1,.36,1),border-color .25s,box-shadow .25s}",
  ".hrh-scroll-cta:hover{transform:translateY(-2px);border-color:var(--hof-accent-light);box-shadow:0 14px 32px -8px rgba(0,0,0,0.9),0 0 28px -4px rgba(224,168,46,0.5)}",
  ".hrh-scroll-dot{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:var(--hof-accent-light);color:#090c0e;font-size:14px;font-weight:900;animation:hrh-bounce 1.8s ease-in-out infinite}",
  ".hrh-count{position:absolute;left:0;top:0;z-index:3;font-family:'Caveat',cursive;font-size:clamp(1.25rem,1.9vw,1.95rem);font-weight:700;line-height:1;white-space:nowrap;color:var(--hof-accent-light);transform-origin:0 50%;filter:drop-shadow(0 3px 10px rgba(0,0,0,0.85))}",
  "@keyframes hrh-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}",
  ".hrh-grid-head{position:absolute;z-index:6;display:flex;align-items:center;justify-content:space-between;gap:12px;opacity:0;pointer-events:none}",
  ".hrh-grid{position:absolute;inset:0;z-index:5;pointer-events:none}",
  ".hrh-card{position:absolute;left:0;top:0;opacity:0;color:inherit;text-decoration:none;display:block}",
  ".hrh-card:focus-visible{outline:2px solid var(--hof-accent-light);outline-offset:4px;border-radius:16px}",
  ".hrh-card-img{position:relative;overflow:hidden;background:#0d1115;border-radius:16px;border:1px solid rgba(255,255,255,0.11);transition:border-color .35s cubic-bezier(.22,1,.36,1),box-shadow .35s cubic-bezier(.22,1,.36,1),transform .35s cubic-bezier(.22,1,.36,1)}",
  ".hrh-card:hover .hrh-card-img{border-color:color-mix(in srgb,var(--slate-accent,#e0a82e) 65%,rgba(255,255,255,0.22));transform:translateY(-4px);box-shadow:inset 0 1px 0 rgba(255,255,255,0.22),0 24px 48px -12px rgba(0,0,0,0.9),0 0 32px -10px color-mix(in srgb,var(--slate-accent,#e0a82e) 42%,transparent)!important}",
  ".hrh-card-img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;transition:transform .65s cubic-bezier(.22,1,.36,1)}",
  ".hrh-card:hover .hrh-card-img img{transform:scale(1.04)}",
  ".hrh-cap{width:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 6px 0}",
  ".hrh-cap span{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:Anton,Impact,'Arial Narrow',sans-serif;font-size:clamp(0.92rem,0.78rem + 0.55vw,1.32rem);font-weight:400;letter-spacing:.065em;word-spacing:.08em;line-height:1.18;text-transform:uppercase;padding-inline:0.04em;background-image:var(--cap-grad,linear-gradient(90deg,color-mix(in srgb,var(--cap-accent,var(--hof-accent-light)) 45%,#ffffff) 0%,var(--cap-accent,var(--hof-accent-light)) 45%,color-mix(in srgb,var(--cap-accent,var(--hof-accent-light)) 55%,var(--hof-accent-deep)) 75%,color-mix(in srgb,var(--cap-accent,var(--hof-accent-light)) 45%,#ffffff) 100%));background-size:240% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:hrh-shimmer 7s ease-in-out infinite;transition:filter .25s ease}",
  ".hrh-card:hover .hrh-cap span{filter:brightness(1.2)}",
  "@keyframes hrh-shimmer{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}",
  "@keyframes hrh-rise{from{transform:translateY(60%);filter:blur(12px);opacity:0}60%{opacity:1}to{transform:none;filter:blur(0);opacity:1}}",
  "@keyframes hrh-port{from{clip-path:inset(0 0 100% 0);filter:blur(8px)}to{clip-path:inset(0 0 0 0);filter:blur(0)}}",
  "@keyframes hrh-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
  "@media (max-width:719px){.hrh-links,.hrh-issue{display:none}.hrh-cap{padding-top:7px}.hrh-foot{flex-direction:column;align-items:flex-start;gap:14px}.hrh-scroll-cta{padding:7px 9px 7px 14px;font-size:11px}}",
  "@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}.hrh-cap span,.hrh-scroll-dot{animation:none}.hrh-card-img img{transition:none}}",
].join("\n");

const px = (v: number) => v.toFixed(2) + "px";

function prefersReduced() {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function HelixRibbonHero({
  height = "calc(100svh - var(--hrh-nav-h, 64px))",
  screens = 5,
  greeting = "Hey, I'm",
  name = "Phawat",
  portrait,
  portraitAlt = "Portrait",
  projects = [],
  showNav = false,
  brand = "Hall of Fame",
  links = [],
  cta = { label: "Collections", href: "/collections" },
  count = "( 0 entries )",
  bio = "My personal archive of films, series, anime, games, and music worth remembering.",
  scrollHint = "Scroll down",
  background = "var(--hof-bg)",
  foreground = "var(--hof-text)",
  autoPlay = false,
  fontHref = FONT_HREF,
  className,
}: HelixRibbonHeroProps) {
  const rootRef = React.useRef<HTMLElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const viewRef = React.useRef<HTMLDivElement | null>(null);
  const groupRef = React.useRef<HTMLDivElement | null>(null);
  const screwRef = React.useRef<HTMLDivElement | null>(null);
  const l1Ref = React.useRef<HTMLDivElement | null>(null);
  const l2Ref = React.useRef<HTMLDivElement | null>(null);
  const portRef = React.useRef<HTMLDivElement | null>(null);
  const countRef = React.useRef<HTMLDivElement | null>(null);
  const footRef = React.useRef<HTMLDivElement | null>(null);
  const heroTopRef = React.useRef<HTMLDivElement | null>(null);
  const gridRef = React.useRef<HTMLDivElement | null>(null);
  const gridHeadRef = React.useRef<HTMLDivElement | null>(null);

  // Build 12 ribbon frames strictly from the Top 6 (with #1 highest-rated at the very top of the helix)
  const ribbon = React.useMemo(() => {
    const topSix: HelixProject[] =
      projects.length > 0
        ? projects.slice(0, 6)
        : Array.from({ length: 6 }, (_, i) => ({
            src: makeFallbackArt(i + 1, `HALL OF FAME · ${String(i + 1).padStart(2, "0")}`),
            title: `Entry ${i + 1}`,
          }));

    const filled: HelixProject[] = [];
    for (let i = 0; i < 12; i++) {
      const item = topSix[i % topSix.length];
      filled.push({
        ...item,
        src: item.src || makeFallbackArt(i + 1, item.title),
      });
    }
    return filled.reverse();
  }, [projects]);

  // Closing grid displays only real entries (up to 6)
  const tiles = React.useMemo(
    () =>
      projects.slice(0, 6).map((p, i) => ({
        ...p,
        src: p.src || makeFallbackArt(i + 1, p.title),
      })),
    [projects],
  );

  const portraitSrc = portrait || FALLBACK_PORTRAIT;

  const [ready, setReady] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    setReduced(prefersReduced());
    let live = true;
    const go = () => live && setReady(true);
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    const t = window.setTimeout(go, 2500);
    if (fonts) {
      Promise.all([fonts.load("400 100px Anton"), fonts.load("700 13px 'Inter Tight'")])
        .catch(() => undefined)
        .then(go);
    } else {
      go();
    }
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const view = viewRef.current;
    const group = groupRef.current;
    const screw = screwRef.current;
    const l1 = l1Ref.current;
    const l2 = l2Ref.current;
    const port = portRef.current;
    const countEl = countRef.current;
    const foot = footRef.current;
    const heroTop = heroTopRef.current;
    const grid = gridRef.current;
    const gridHead = gridHeadRef.current;
    if (
      !ready ||
      !root ||
      !stage ||
      !view ||
      !group ||
      !screw ||
      !l1 ||
      !l2 ||
      !port ||
      !countEl ||
      !foot ||
      !grid
    )
      return;

    const slices = Array.from(screw.children) as HTMLDivElement[];
    const cards = Array.from(grid.children) as HTMLElement[];
    const n = ribbon.length;
    const S = HELIX.slices;

    const L = {
      W: 0,
      H: 0,
      R: 0,
      cw: 0,
      ch: 0,
      pitch: 0,
      dTheta: 0,
      persp: 0,
      zHead: 0,
      l1x: 0,
      l2x: 0,
      cols: 3,
      slot: [] as { x: number; y: number }[],
      tw: 0,
      th: 0,
      gridW: 0,
      gridX: 0,
      gridH: 0,
      top: 0,
      bot: 0,
      g: 0,
    };

    const layout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      L.W = W;
      L.H = H;
      const mobile = W < 720;
      const g = parseFloat(getComputedStyle(foot).paddingLeft) || 24;
      L.g = g;

      // helix
      const U = mobile ? W * 0.68 : Math.max(Math.min(W, H * 1.6), H * 0.62);
      L.cw = U * 0.4;
      L.ch = L.cw / 1.5;
      L.dTheta = (Math.PI * 2) / HELIX.perTurn;
      L.R = L.cw / L.dTheta;
      L.pitch = L.ch * (mobile ? 1.5 : HELIX.pitch);
      L.persp = U * (mobile ? 1.3 : 1.05);
      view.style.perspective = px(L.persp);
      const sw = 2 * L.R * Math.sin(L.dTheta / S / 2);
      const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2);
      const skew = (Math.atan2(dy, sw) * 180) / Math.PI;
      for (let k = 0; k < slices.length; k++) {
        const back = k % 2;
        const i = Math.floor(k / (2 * S));
        const j = Math.floor(k / 2) % S;
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S);
        const y = -(L.pitch * a) / (Math.PI * 2);
        const el = slices[k];
        el.style.width = px(sw + 2);
        el.style.height = px(L.ch);
        el.style.backgroundSize = px(sw * S) + " " + px(L.ch);
        el.style.backgroundPosition = px(1 - (back ? S - 1 - j : j) * sw) + " 0px";
        el.style.transform =
          "rotateY(" +
          ((a * 180) / Math.PI).toFixed(3) +
          "deg) translate3d(" +
          px(-sw / 2 - 1) +
          "," +
          px(y - L.ch / 2 + dy / 2) +
          "," +
          px(L.R) +
          ") skewY(" +
          (-skew).toFixed(3) +
          "deg)" +
          (back ? " translateX(" + px(sw + 2) + ") rotateY(180deg)" : "");
      }

      // headline
      L.zHead = -L.R * 0.45;
      const s = L.persp / (L.persp - L.zHead);
      l1.style.fontSize = "100px";
      l2.style.fontSize = "100px";
      const w1 = l1.offsetWidth;
      const w2 = l2.offsetWidth;
      const cap = 0.86;
      const base = 0.925;
      const lead1 = l1.querySelector("[data-lead]") as HTMLElement | null;
      const o2 = lead1 ? lead1.offsetWidth / 100 : 0.5;
      const pw = cap * 0.8;
      const gap = 0.06;
      const lg = cap * 0.1;
      const bw = Math.max(w1 / 100 + gap + pw, o2 + w2 / 100);
      const bh = cap * 2 + lg;
      const f = Math.min(
        ((mobile ? 0.72 : 0.8) * W) / bw,
        ((mobile ? 0.30 : 0.47) * H) / bh,
      );
      const capH = cap * f;
      const left = -(bw * f) / 2 + (mobile ? -W * 0.02 : W * 0.015);
      const topY = H * (mobile ? -0.06 : -0.06) - (bh * f) / 2;
      const place = (el: HTMLElement, x: number, capTop: number) => {
        el.style.fontSize = px(f / s);
        el.dataset.x = String(x / s);
        el.dataset.y = String((capTop - base * f + capH) / s);
      };
      place(l1, left, topY);
      place(l2, left + o2 * f, topY + capH + lg * f);
      L.l1x = left;
      L.l2x = left + o2 * f;
      port.style.width = px((pw * f) / s);
      port.style.height = px(capH / s);
      port.dataset.x = String((left + (w1 / 100 + gap) * f) / s);
      port.dataset.y = String(topY / s);

      const ch = countEl.offsetHeight;
      const baseline2 = topY + capH * 2 + lg * f;
      if (mobile) {
        countEl.style.left = px(W / 2 + left);
        countEl.style.top = px(H / 2 + baseline2 + 22);
      } else {
        countEl.style.left = px(W / 2 + left);
        countEl.style.top = px(H / 2 + baseline2 - ch);
      }

      // grid: mathematically constrained on BOTH X and Y so all rows + captions fit 100% inside the viewport
      const cols = mobile ? 2 : 3;
      const rows = Math.max(1, Math.ceil(tiles.length / cols));
      const gx = mobile ? 12 : Math.round(Math.min(26, Math.max(18, W * 0.018)));
      const gy = mobile ? 14 : Math.round(Math.min(24, Math.max(14, H * 0.024)));
      const navEl = stage.querySelector(".hrh-nav") as HTMLElement | null;
      const navH = navEl ? navEl.offsetHeight : 0;
      const headerBand = mobile ? 50 : 64;
      const botPad = mobile ? 18 : 22;
      const capRow = mobile ? 26 : 36;
      // On mobile, give cards slightly more vertical room so the bolder header strip never squishes the 3:2 poster
      const cardAspect = mobile ? 1.14 : 1.40;

      // Align desktop max grid width with Navbar's max-w-6xl (1152px) for true visual harmony
      const maxGridW = mobile ? W - 2 * g : Math.min(W - 2 * g, 1152);
      const twFromW = (maxGridW - (cols - 1) * gx) / cols;
      const availH = Math.max(240, H - navH - headerBand - botPad);
      const maxThFromH = (availH - rows * capRow - (rows - 1) * gy) / rows;
      const twFromH = maxThFromH * cardAspect;
      const minTw = mobile ? Math.min(twFromW, 130) : Math.min(twFromW, 180);

      L.cols = cols;
      L.tw = Math.max(minTw, Math.min(twFromW, twFromH));
      L.th = L.tw / cardAspect;
      L.gridW = cols * L.tw + (cols - 1) * gx;
      L.gridX = (W - L.gridW) / 2;
      L.gridH = rows * (L.th + capRow) + (rows - 1) * gy;
      L.top = navH + headerBand;
      L.bot = botPad;
      L.slot = tiles.map((_, i) => ({
        x: L.gridX + (i % cols) * (L.tw + gx),
        y: Math.floor(i / cols) * (L.th + capRow + gy),
      }));
      cards.forEach((c) => {
        const img = c.firstElementChild as HTMLElement;
        img.style.width = px(L.tw);
        img.style.height = px(L.th);
        c.style.width = px(L.tw);
      });
      if (gridHead) {
        gridHead.style.width = px(L.gridW);
        gridHead.style.left = px(L.gridX);
      }
      draw(true);
    };

    let cur = 0;
    let goal = 0;
    const shade = new Float32Array(slices.length).fill(-1);
    const draw = (force?: boolean) => {
      const p = cur;
      const { W, H } = L;
      if (!W) return;
      const calm = reduced;

      const hd = headline(p);
      const out = calm ? 1 - seg(p, PHASE.calmOut[0], PHASE.calmOut[1]) : 1;
      const shift = W * 0.95;
      const z = L.zHead;
      const s = L.persp / (L.persp - z);
      const setHead = (el: HTMLElement, dx: number) => {
        const x = Number(el.dataset.x) + dx / s;
        const y = Number(el.dataset.y);
        el.style.transform = "translate3d(" + px(x) + "," + px(y) + "," + px(z) + ")";
        el.style.opacity = calm ? String(out) : hd.gone ? "0" : "1";
      };
      setHead(l1, calm ? 0 : hd.l1 * shift);
      setHead(port, calm ? 0 : hd.l1 * shift);
      setHead(l2, calm ? 0 : hd.l2 * shift);
      const bioT = calm ? 1 - out : seg(p, PHASE.bio[0], PHASE.bio[1]);
      foot.style.opacity = String(1 - bioT);
      foot.style.pointerEvents = bioT < 0.5 ? "auto" : "none";
      foot.style.transform = "translateX(-50%) translateY(" + px(bioT * 36) + ")";
      if (heroTop) {
        heroTop.style.opacity = String(1 - bioT);
        heroTop.style.transform = "translateX(-50%) translateY(" + px(-bioT * 24) + ")";
      }
      const cT = calm ? 1 - out : seg(p, PHASE.split[0], PHASE.split[0] + 0.08);
      countEl.style.opacity = String(1 - cT);
      countEl.style.transform = "rotate(-4deg) translateX(" + px(-cT * 30) + ")";

      const hx = helix(p);
      if (calm || hx.t <= 0 || hx.t >= 1) {
        group.style.visibility = "hidden";
      } else {
        group.style.visibility = "visible";
        const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2);
        const reach = H / 2 + span / 2 + L.ch * 1.6;
        const rise = reach - hx.rise * 2 * reach;
        const phi = hx.spin;
        const screwY = -(L.pitch * phi) / (Math.PI * 2);
        const centre = -(span / 2) + screwY;
        group.style.transform =
          "translate3d(" +
          px(W < 720 ? 0 : -W * 0.04) +
          "," +
          px(rise - centre) +
          "," +
          px(-L.R) +
          ") rotateZ(" +
          (W < 720 ? -10 : HELIX.tiltZ) +
          "deg) rotateX(" +
          (W < 720 ? -6 : HELIX.tiltX) +
          "deg)";
        screw.style.transform =
          "rotateY(" + ((phi * 180) / Math.PI).toFixed(3) + "deg) translateY(" + px(screwY) + ")";
        for (let k = 0; k < slices.length; k++) {
          const i = Math.floor(k / (2 * S));
          const j = Math.floor(k / 2) % S;
          const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi;
          const c = k % 2 ? -Math.cos(a) : Math.cos(a);
          if (c < -0.05) continue;
          const b = 0.66 + 0.34 * Math.max(0, c);
          if (force || Math.abs(b - shade[k]) > 0.015) {
            shade[k] = b;
            slices[k].style.filter = "brightness(" + b.toFixed(3) + ")";
          }
        }
      }

      const scrollY = gridScroll(p);
      const avail = H - L.top - L.bot;
      const centeredEndY = L.top + (avail - L.gridH) / 2;
      // On tall mobile screens, cap top whitespace so the grid doesn't float way down with a void above it
      const endY =
        L.gridH <= avail
          ? W < 720
            ? Math.min(centeredEndY, L.top + 20)
            : centeredEndY
          : H - L.bot - L.gridH;
      const landY = L.gridH <= avail ? endY + 24 : L.top;
      const baseY = landY + (endY - landY) * scrollY;
      if (gridHead) {
        const headT = calm
          ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1])
          : easeOut(seg(p, 0.56, 0.72));
        gridHead.style.opacity = String(headT);
        gridHead.style.pointerEvents = headT > 0.75 ? "auto" : "none";
        const headTop = Math.max(12, baseY - (W < 720 ? 36 : 48));
        gridHead.style.transform =
          "translate3d(0," + px(headTop + (1 - headT) * 10) + ",0)";
      }
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const slot = L.slot[i];
        const t = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : gridCard(p, i);
        if (t <= 0) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }
        el.style.pointerEvents = t >= 0.8 ? "auto" : "none";
        const img = el.firstElementChild as HTMLElement;
        const cap = el.lastElementChild as HTMLElement;
        if (calm) {
          el.style.opacity = String(t);
          el.style.transform = "translate(" + px(slot.x) + "," + px(baseY + slot.y) + ")";
          img.style.width = px(L.tw);
          img.style.height = px(L.th);
          cap.style.opacity = "1";
          continue;
        }
        const k = 1 - t;
        const grow = 1 + 0.4 * k;
        const w = L.tw * grow;
        const h = L.th * grow;
        const row = Math.floor(i / L.cols);
        const col = i % L.cols;
        const sx = slot.x - (w - L.tw) / 2;
        const sy = baseY + slot.y;
        let fromX = sx;
        let fromY = sy;
        if (row > 0) fromY = H + h * 0.1;
        else if (col === 0) fromX = -w * 1.05;
        else if (col === L.cols - 1) fromX = W + w * 0.05;
        else fromY = -h * 1.05;
        const x = sx + (fromX - sx) * k;
        const y = sy + (fromY - sy) * k;
        img.style.width = px(w);
        img.style.height = px(h);
        el.style.width = px(w);
        el.style.opacity = String(Math.min(1, t * 3));
        img.style.filter = k > 0.01 ? "blur(" + (k * 7).toFixed(2) + "px)" : "";
        el.style.transform =
          "translate(" +
          px(x) +
          "," +
          px(y) +
          ") perspective(" +
          px(L.persp) +
          ") rotateX(" +
          (k * 16).toFixed(2) +
          "deg)";
        cap.style.opacity = String(seg(t, 0.8, 1));
      }
    };

    const target = () => {
      const r = root.getBoundingClientRect();
      const stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
      const run = r.height - stage.offsetHeight;
      return run > 0 ? clamp01((stickyTop - r.top) / run) : 0;
    };

    let auto = autoPlay && !reduced && target() < 0.002;
    let autoT0 = -1;
    const INTRO = 1400;
    const stop = () => {
      if (!auto) return;
      auto = false;
      goal = target();
    };
    let raf = 0;
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (auto) {
        if (now - start > INTRO) {
          if (autoT0 < 0) autoT0 = now;
          goal = autoProgress(now - autoT0);
        } else goal = 0;
      } else goal = target();
      if (reduced) cur = goal;
      else {
        const k = 1 - Math.exp(-dt / (auto ? 40 : 110));
        cur += (goal - cur) * k;
        if (Math.abs(goal - cur) < 0.00005) cur = goal;
      }
      draw();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    let visible = true;
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(root);
    const onUser = () => stop();
    const onScroll = () => {
      if (auto && Math.abs(target() - 0) > 0.002) stop();
    };
    window.addEventListener("wheel", onUser, { passive: true });
    window.addEventListener("touchstart", onUser, { passive: true });
    window.addEventListener("keydown", onUser);
    window.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);
    layout();
    document.fonts?.ready.then(() => layout());
    cur = auto ? 0 : target();
    draw(true);
    root.setAttribute("data-ready", "true");
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("wheel", onUser);
      window.removeEventListener("touchstart", onUser);
      window.removeEventListener("keydown", onUser);
      window.removeEventListener("scroll", onScroll);
    };
  }, [ready, reduced, autoPlay, greeting, name, ribbon.length, tiles.length]);

  const letters = (text: string, delay0: number) =>
    Array.from(text).map((c, i) => (
      <span key={i} className="hrh-ch" style={{ animationDelay: delay0 + i * 0.045 + "s" }}>
        {c === " " ? <span style={{ display: "inline-block", width: "0.12em" }} /> : c}
      </span>
    ));
  const firstWord = greeting.split(" ")[0];
  const restWords = greeting.slice(firstWord.length);

  return (
    <section
      ref={rootRef}
      className={"hrh-root" + (className ? " " + className : "")}
      style={{
        height: "calc(" + height + " * " + (screens + 1) + ")",
        ["--hrh-bg" as string]: background,
        ["--hrh-fg" as string]: foreground,
      }}
      aria-label={greeting + " " + name}
    >
      {fontHref && <link rel="stylesheet" href={fontHref} />}
      <style>{CSS}</style>
      <div ref={stageRef} className="hrh-stage" style={{ height, width: "100%" }}>
        <div className="hrh-grain" aria-hidden="true" />

        {/* Poster-style top masthead strip (fades cleanly as you scroll into the 3D reel) */}
        <div ref={heroTopRef} className="hrh-topmeta hrh-fade" aria-hidden="true">
          <span className="hrh-sticker">Archive Edition</span>
          <span className="hrh-issue">Personal Hall of Fame · Vol. 01</span>
        </div>

        <div ref={viewRef} className="hrh-view">
          <div className="hrh-scene">
            <h1 ref={l1Ref} className="hrh-line" style={{ margin: 0 }} aria-label={greeting + " " + name}>
              <span data-lead="" style={{ display: "inline-block" }}>
                {letters(firstWord + " ", 0.08)}
              </span>
              {letters(restWords.trimStart(), 0.08 + (firstWord.length + 1) * 0.045)}
            </h1>
            <div ref={portRef} className="hrh-port">
              <img
                src={portraitSrc}
                alt={portraitAlt}
                width={480}
                height={600}
                style={{ maxWidth: "none" }}
                draggable={false}
              />
            </div>
            <div ref={l2Ref} className="hrh-line" aria-hidden="true">
              <TextGradient
                as="span"
                colors={["#f7f5ee", "#ffd60a", "#ffb703", "#72efdd", "#f7f5ee"]}
                duration={14}
                angle={135}
                className="hrh-ch"
                transition={{ duration: 14, ease: "linear", repeat: Number.POSITIVE_INFINITY }}
              >
                {name}
              </TextGradient>
            </div>
            <div ref={groupRef} className="hrh-group" aria-hidden="true" style={{ visibility: "hidden" }}>
              <div ref={screwRef} className="hrh-screw">
                {ribbon.flatMap((pr, i) =>
                  Array.from({ length: HELIX.slices * 2 }, (_, j) => (
                    <div
                      key={i + "-" + j}
                      className="hrh-slice"
                      style={{ backgroundImage: "url(" + JSON.stringify(pr.src) + ")" }}
                    />
                  )),
                )}
              </div>
            </div>
          </div>
        </div>

        <div ref={countRef} className="hrh-count">
          <span className="hrh-fade" style={{ display: "block" }}>
            {count}
          </span>
        </div>

        {/* Magazine-poster style header lockup aligned with the 3x2 / 2x3 landed grid */}
        {tiles.length > 0 && (
          <div ref={gridHeadRef} className="hrh-grid-head" style={{ top: 0 }}>
            <div className="flex items-baseline gap-2.5 sm:gap-3">
              <span
                className="font-display text-2xl uppercase leading-none tracking-[0.065em] text-[#f7f5ee] sm:text-3xl"
                style={{
                  textShadow:
                    "0 3px 0 rgba(0,0,0,0.9), 0 10px 24px rgba(0,0,0,0.65)",
                }}
              >
                Top Picks
              </span>
              <span className="font-script -rotate-6 text-lg leading-none text-[var(--hof-accent-light)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-2xl">
                Top {tiles.length}
              </span>
            </div>
            <Link
              to="/collections"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--hof-text-soft)] transition-all hover:border-[var(--hof-accent-light)]/60 hover:bg-white/[0.1] hover:text-white sm:px-3.5 sm:text-[11px]"
            >
              <span className="sm:hidden">Collections</span>
              <span className="hidden sm:inline">All Collections</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}

        <div ref={gridRef} className="hrh-grid">
          {tiles.map((pr, i) => {
            const slateAccent = pr.accent || "#e0a82e";
            const reelNum = String(pr.rank ?? i + 1).padStart(2, "0");
            const isTopOne = pr.rank === 1;
            const cardContent = (
              <>
                <div
                  className={`hrh-card-img group/slate flex flex-col overflow-hidden ${
                    isTopOne ? "hof-rank1-wave" : ""
                  }`}
                  style={{
                    ["--slate-accent" as string]: slateAccent,
                    boxShadow: isTopOne
                      ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 18px 40px -12px rgba(0,0,0,0.88), 0 0 30px -8px rgba(224,168,46,0.34)"
                      : "inset 0 1px 0 rgba(255,255,255,0.12), 0 16px 36px -12px rgba(0,0,0,0.84)",
                  }}
                >
                  {/* Poster-Grade High-Contrast Editorial Header — bold & readable on mobile & desktop */}
                  <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-white/12 bg-[#0d1217] px-2 py-1.5 sm:gap-2 sm:px-3.5 sm:py-2.5">
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                      <span
                        className="inline-flex -rotate-2 items-center whitespace-nowrap rounded-md border border-[#090c0e]/70 px-1.5 py-0.5 font-display text-[12px] uppercase leading-none tracking-[0.06em] text-[#090c0e] shadow-[2px_2px_0_rgba(0,0,0,0.65)] sm:px-2.5 sm:py-1 sm:text-[14px]"
                        style={{ backgroundColor: slateAccent }}
                      >
                        #{reelNum}
                      </span>
                      {pr.tier && (
                        <span className="inline-flex items-center whitespace-nowrap rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase leading-none tracking-[0.06em] text-[#f5f3ec] sm:px-2 sm:py-1 sm:text-[11.5px]">
                          {pr.tier}
                          <span className="hidden sm:inline">&nbsp;TIER</span>
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap tabular-nums">
                      {pr.rating != null && (
                        <span className="inline-flex items-center gap-1 text-[12.5px] font-extrabold text-white sm:text-[14.5px]">
                          <span style={{ color: slateAccent }}>★</span>
                          <span>{pr.rating.toFixed(1)}</span>
                        </span>
                      )}
                      {pr.meta && (
                        <span className="hidden truncate text-[12px] font-semibold text-[#cbc8be] sm:inline">
                          {pr.rating != null ? "· " : ""}
                          {pr.meta}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pure unobstructed edge-to-edge cinema poster */}
                  <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
                    <img
                      src={pr.src}
                      alt={pr.title}
                      width={720}
                      height={480}
                      className="h-full w-full object-cover"
                      style={{ maxWidth: "none" }}
                      loading="lazy"
                      draggable={false}
                    />

                    {/* Subtle specular hover vignette + Apple glass open pill */}
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-end p-2.5 opacity-0 transition-opacity duration-300 group-hover/slate:opacity-100"
                      style={{
                        background:
                          "linear-gradient(to top, rgba(6,9,11,0.72) 0%, transparent 100%)",
                      }}
                    >
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white shadow-lg backdrop-blur-md"
                        aria-hidden="true"
                      >
                        <span>Open</span>
                        <span style={{ color: slateAccent }}>↗</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className="hrh-cap"
                  style={{
                    opacity: 0,
                    ["--cap-accent" as string]: slateAccent,
                    ...(pr.gradient ? { ["--cap-grad" as string]: pr.gradient } : {}),
                  }}
                >
                  <span
                    style={{
                      filter:
                        "drop-shadow(0 2px 0 rgba(0,0,0,0.88)) drop-shadow(0 6px 14px rgba(0,0,0,0.6))",
                    }}
                  >
                    {pr.title}
                  </span>
                </div>
              </>
            );
            return pr.href ? (
              <Link key={pr.href + i} to={pr.href} className="hrh-card hrh-slate-card">
                {cardContent}
              </Link>
            ) : (
              <div key={i} className="hrh-card hrh-slate-card">
                {cardContent}
              </div>
            );
          })}
        </div>

        <div ref={footRef} className="hrh-foot">
          <p className="hrh-bio hrh-fade">{bio}</p>
          <button
            type="button"
            onClick={() => {
              const stageH = stageRef.current?.offsetHeight || window.innerHeight;
              window.scrollBy({ top: stageH * 1.15, behavior: reduced ? "auto" : "smooth" });
            }}
            className="hrh-scroll-cta hrh-fade"
            aria-label={scrollHint}
          >
            <span>Scroll to Enter Reel</span>
            <span className="hrh-scroll-dot" aria-hidden="true">
              ↓
            </span>
          </button>
        </div>

        {showNav && (
          <nav className="hrh-nav hrh-fade" aria-label="Hero">
            <Link to="/">{brand}</Link>
            <div className="hrh-links">
              {links.map((l, i) => (
                <React.Fragment key={l.label}>
                  {i > 0 && <span aria-hidden="true">/</span>}
                  <Link to={l.href}>{l.label}</Link>
                </React.Fragment>
              ))}
            </div>
            <Link to={cta.href}>{cta.label}</Link>
          </nav>
        )}
      </div>
    </section>
  );
}
