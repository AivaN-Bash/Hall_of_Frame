import { Link } from "react-router-dom";
import { TriquetraMark } from "@/lib/motion";
import { useSite } from "@/lib/site";

export function Footer() {
  const { site } = useSite();

  return (
    <footer className="relative bg-[var(--hof-surface)]/90 py-10 backdrop-blur-sm">
      <div className="hof-divider absolute inset-x-0 top-0" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.08em] text-[var(--hof-text)]">
            <TriquetraMark className="h-3.5 w-3.5 text-[var(--hof-accent-light)]" />
            <span>{site?.siteName || "Hall of Fame"}</span>
          </p>
          <p className="max-w-md text-xs leading-relaxed text-[var(--hof-muted)]">
            {site?.aboutBio ||
              "A personal archive of films, series, anime, games, and music worth remembering."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[var(--hof-text-soft)]">
          <Link to="/" className="transition-colors hover:text-[var(--hof-accent-light)]">
            Home
          </Link>
          <Link to="/collections" className="transition-colors hover:text-[var(--hof-accent-light)]">
            Collections
          </Link>
          <Link to="/about" className="transition-colors hover:text-[var(--hof-accent-light)]">
            About
          </Link>
        </div>
      </div>
    </footer>
  );
}
