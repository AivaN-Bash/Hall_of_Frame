import { useAuth } from "@/lib/auth";
import { useSite } from "@/lib/site";
import DoodleCrewFooter, { type FooterAction, type FooterColumn } from "./DoodleCrewFooter";

export function Footer() {
  const { site } = useSite();
  const { isAdmin } = useAuth();

  const siteName = site?.siteName || "Hall of Fame";
  const entryCount = site?.entryCount ?? 0;

  const columns: FooterColumn[] = [
    {
      title: "Explore",
      links: [
        { label: "Home", href: "/" },
        { label: "Collections", href: "/collections" },
        { label: "About", href: "/about" },
      ],
    },
    {
      title: "Shelves",
      links: [
        { label: "Series", href: "/collections/series" },
        { label: "Films", href: "/collections/films" },
        { label: "Anime", href: "/collections/anime" },
        { label: "Games", href: "/collections/games" },
      ],
    },
    {
      title: "Archive",
      links: [
        { label: isAdmin ? "Admin Studio" : "Curator Login", href: isAdmin ? "/admin" : "/login" },
        { label: `${entryCount} Curated Entries` },
      ],
    },
  ];

  const actions: FooterAction[] = [
    {
      label: "Browse Collections",
      href: "/collections",
      icon: "star",
      variant: "outline",
    },
    {
      label: isAdmin ? "Open Studio" : "About This Archive",
      href: isAdmin ? "/admin" : "/about",
      icon: "sparkle",
      variant: "solid",
    },
  ];

  return (
    <DoodleCrewFooter
      wordmark={siteName}
      brand={siteName}
      blurb={
        site?.aboutBio ||
        "A personal archive of films, series, anime, and games worth remembering."
      }
      tagline="Stories that stay with you long after the credits roll."
      columns={columns}
      actions={actions}
      copyright={`© ${new Date().getFullYear()} ${siteName}. Curated by hand.`}
      preset="winden"
      doodleCount={10}
      backToTop
    />
  );
}
