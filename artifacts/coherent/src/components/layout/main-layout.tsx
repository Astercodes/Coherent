import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { currentItem } from "./nav";
import { SidebarContent } from "./sidebar";

export default function MainLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  // Prism is one dark room, so it goes right to the edges.
  const bleed = /^\/prism(\/|$)/.test(location);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
    const page = currentItem(location)?.label;
    document.title = page ? `${page} · Coherent` : "Coherent";
  }, [location]);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground lg:flex-row print:block print:h-auto print:overflow-visible print:bg-white">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block print:hidden">
        <SidebarContent />
      </aside>

      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 lg:hidden print:hidden">
        <Link href="/" className="rounded-lg">
          <Logo className="text-lg" />
        </Link>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-muted" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-border bg-card p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Go to another part of Coherent</SheetDescription>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main ref={mainRef} className={cn("min-h-0 min-w-0 flex-1 overflow-y-auto print:overflow-visible print:p-0", !bleed && "p-4 md:p-8")}>
        <div className={cn("mx-auto h-full w-full print:h-auto", !bleed && "max-w-6xl")}>{children}</div>
      </main>
    </div>
  );
}
