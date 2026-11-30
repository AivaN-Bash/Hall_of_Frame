import "@/index.css";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "motion/react";
import { AuthProvider } from "@/lib/auth";
import { SiteProvider } from "@/lib/site";
import { PageTransition } from "@/lib/motion";
import { ToastProvider } from "@/components/ui/toast";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

import HomePage from "@/pages/HomePage";

const CollectionsPage = lazy(() => import("@/pages/CollectionsPage"));
const CategoryPage = lazy(() => import("@/pages/CategoryPage"));
const EntryPage = lazy(() => import("@/pages/EntryPage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const AdminPage = lazy(() => import("@/pages/AdminPage"));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <p className="animate-pulse text-sm text-[var(--hof-muted)]">Loading...</p>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<RouteFallback />}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><HomePage /></PageTransition>} />
          <Route path="/collections" element={<PageTransition><CollectionsPage /></PageTransition>} />
          <Route path="/collections/:slug" element={<PageTransition><CategoryPage /></PageTransition>} />
          <Route path="/entry/:slug" element={<PageTransition><EntryPage /></PageTransition>} />
          <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
          <Route path="/login" element={<PageTransition><LoginPage /></PageTransition>} />
          <Route path="/admin" element={<PageTransition><AdminPage /></PageTransition>} />
          <Route
            path="*"
            element={
              <PageTransition>
                <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
                  <p className="text-sm text-[var(--hof-muted)]">Page not found.</p>
                  <Link
                    to="/"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--hof-accent-light)] transition-colors hover:text-[var(--hof-text)]"
                  >
                    &larr; Back to Hall of Fame
                  </Link>
                </div>
              </PageTransition>
            }
          />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <SiteProvider>
                <div className="flex min-h-svh flex-col bg-transparent">
                  <Navbar />
                  <main className="flex-1">
                    <AnimatedRoutes />
                  </main>
                  <Footer />
                </div>
              </SiteProvider>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
