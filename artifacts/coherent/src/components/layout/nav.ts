import {
  BarChart3, BookOpen, Compass, Flame, FolderKanban, LayoutDashboard, Library,
  MessageSquare, Microscope, Swords, Target, Telescope, Users, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; icon: LucideIcon; label: string };

export const NAV_GROUPS: { label?: string; items: NavItem[] }[] = [
  { items: [{ href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" }] },
  {
    label: "Practice",
    items: [
      { href: "/simulations", icon: MessageSquare, label: "Simulations" },
      { href: "/arena", icon: Swords, label: "Arena" },
      { href: "/missions", icon: Target, label: "Missions" },
      { href: "/scenario", icon: Compass, label: "Scenario Search" },
    ],
  },
  {
    label: "Study",
    items: [
      { href: "/dissector", icon: Microscope, label: "Dissector" },
      { href: "/observatory", icon: Telescope, label: "Observatory" },
      { href: "/library", icon: BookOpen, label: "Library" },
      { href: "/models", icon: Users, label: "Models" },
    ],
  },
  {
    label: "Grow",
    items: [
      { href: "/vault", icon: Library, label: "Vault" },
      { href: "/goals", icon: Flame, label: "Goal Engine" },
      { href: "/insights", icon: BarChart3, label: "Insights" },
      { href: "/portfolio", icon: FolderKanban, label: "Portfolio" },
    ],
  },
];

export const isCurrent = (item: NavItem, location: string) =>
  location === item.href || location.startsWith(`${item.href}/`);

export const currentItem = (location: string) =>
  NAV_GROUPS.flatMap((g) => g.items).find((item) => isCurrent(item, location));
