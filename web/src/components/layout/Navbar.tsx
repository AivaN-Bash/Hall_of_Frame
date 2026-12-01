import * as React from "react";
import { Menu, Search, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { CommandSearch } from "@/components/layout/CommandSearch";
import { RandomLetterSwap } from "@/components/ui/random-letter-swap";
import { useAuth } from "@/lib/auth";
import { APPLE_EASE, APPLE_SPRING, TriquetraMark } from "@/lib/motion";
import { useSite } from "@/lib/site";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Collections", to: "/collections" },
  { label: "About", to: "/about" },
];

export function Navbar() {
  const { site } = useSite();
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  const siteName = site?.siteName || "Hall of Fame";

  // Global Cmd/Ctrl + K shortcut to open archive search
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[var(--hof-border-subtle)] bg-[color-mix(in_srgb,var(--hof-surface)_84%,transparent)] backdrop-blur-md supports-[backdrop-filter]:bg-[color-mix(in_srgb,var(--hof-surface)_78%,transparent)]">
        {/* 3-column grid on md+ keeps center nav mathematically dead-center */}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:grid md:h-[74px] md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Brand */}
          <Link
            to="/"
            className="group inline-flex items-center gap-2.5 justify-self-start text-[15px] font-bold tracking-[0.08em] uppercase text-[var(--hof-text)] transition-colors hover:text-[var(--hof-accent-light)] md:text-base"
          >
            <TriquetraMark className="h-[18px] w-[18px] shrink-0 text-[var(--hof-accent-light)] transition-transform duration-700 ease-out group-hover:rotate-60" />
            <span>{siteName}</span>
          </Link>

          {/* Center: True-centered navigation */}
          <nav
            className="hidden items-center justify-self-center gap-9 md:flex"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative py-2 text-[15px] font-medium transition-colors",
                    isActive
                      ? "text-[var(--hof-text)]"
                      : "text-[var(--hof-muted)] hover:text-[var(--hof-text)]",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <RandomLetterSwap
                      label={item.label}
                      staggerDuration={0.025}
                      transition={{ duration: 0.6, type: "spring" }}
                      className="cursor-pointer"
                    />
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-indicator"
                        transition={APPLE_SPRING}
                        className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[var(--hof-accent-light)] shadow-[0_0_8px_var(--hof-accent-light)]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right: Search + Auth controls */}
          <div className="hidden items-center justify-self-end gap-3 md:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)]/80 px-3.5 py-2 text-[13px] text-[var(--hof-muted)] transition-all hover:border-[var(--hof-accent)] hover:text-[var(--hof-text)]"
              aria-label="Search archive (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-[var(--hof-accent-light)]" />
              <span>Search</span>
              <kbd className="ml-1 rounded border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--hof-muted)]">
                ⌘K
              </kbd>
            </button>

            {isAdmin ? (
              <>
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    cn(
                      "rounded-lg border border-[var(--hof-accent)] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-colors",
                      isActive
                        ? "bg-[var(--hof-accent-light)] text-[var(--hof-shadow)]"
                        : "bg-[var(--hof-card)] text-[var(--hof-text)] hover:bg-[var(--hof-accent-deep)]",
                    )
                  }
                >
                  Studio
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cursor-pointer px-1 text-xs font-semibold uppercase tracking-wider text-[var(--hof-muted)] transition-colors hover:text-[var(--hof-text)]"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="rounded-lg border border-[var(--hof-accent)] bg-[var(--hof-card)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--hof-text)] transition-colors hover:bg-[var(--hof-accent-deep)]"
              >
                Login
              </Link>
            )}
          </div>

          {/* Mobile: Search + Menu */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--hof-border-subtle)]/70 bg-[var(--hof-card)]/60 text-[var(--hof-text)] transition-colors hover:bg-[var(--hof-card)]"
              aria-label="Open archive search"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-[18px] w-[18px] text-[var(--hof-accent-light)]" />
            </button>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--hof-border-subtle)]/70 bg-[var(--hof-card)]/60 text-[var(--hof-text)] transition-colors hover:bg-[var(--hof-card)]"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile collapsible menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              id="mobile-nav-drawer"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: APPLE_EASE }}
              className="overflow-hidden border-t border-[var(--hof-border-subtle)] bg-[var(--hof-surface)] px-4 md:hidden"
            >
              <div className="flex flex-col gap-2 py-4">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "rounded-lg px-3.5 py-2.5 text-[15px] font-medium",
                        isActive
                          ? "bg-[var(--hof-card)] text-[var(--hof-accent-light)]"
                          : "text-[var(--hof-muted)] hover:bg-[var(--hof-card)] hover:text-[var(--hof-text)]",
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}

                <div className="mt-2 border-t border-[var(--hof-border-subtle)] pt-3">
                  {isAdmin ? (
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg border border-[var(--hof-accent)] bg-[var(--hof-card)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--hof-text)]"
                      >
                        Studio
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                      >
                        Logout
                      </button>
                    </div>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="inline-block rounded-lg border border-[var(--hof-accent)] bg-[var(--hof-card)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--hof-text)]"
                    >
                      Login
                    </Link>
                  )}
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
