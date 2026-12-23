import { Link, useLocation } from "wouter";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, isCurrent } from "./nav";

/** The navigation itself. The desktop sidebar and the phone drawer both show it. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [location] = useLocation();
  const { state, signOut } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-4 pt-6">
        <Link href="/dashboard" onClick={onNavigate} className="inline-block rounded-lg">
          <Logo />
        </Link>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {NAV_GROUPS.map((group, i) => (
          <div key={group.label ?? i}>
            {group.label && <p className="mb-1 px-3 text-xs font-semibold text-muted-foreground/70">{group.label}</p>}
            {group.items.map((item) => {
              const active = isCurrent(item, location);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium transition-colors duration-200",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {state === "signed_in" && (
        <div className="border-t border-border p-3">
          <button
            onClick={() => void signOut()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
