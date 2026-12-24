import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import "./practice.css";

export type TabItem = { id: string; label: string; icon: LucideIcon };

/** What the panel of a tab needs, so the two know each other. */
export const tabPanel = (id: string) => ({ id: "tab-panel", role: "tabpanel", "aria-labelledby": `tab-${id}` });

/** The parts of one area. The bar stays in reach while you scroll. */
export function Tabs<T extends TabItem>({ label, tabs, value, onChange, hue }: {
  label: string; tabs: readonly T[]; value: T["id"]; onChange: (id: T["id"]) => void; hue: string;
}) {
  return (
    <div className="ar-tabs" role="tablist" aria-label={label} style={{ "--hue": hue, "--tabs": tabs.length } as CSSProperties}>
      {tabs.map(({ id, label: name, icon: Icon }) => (
        <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={value === id} aria-controls="tab-panel" className="ar-tab" onClick={() => onChange(id)}>
          <Icon className="h-5 w-5" aria-hidden="true" /> {name}
        </button>
      ))}
    </div>
  );
}
