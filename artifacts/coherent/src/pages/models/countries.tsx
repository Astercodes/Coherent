import { useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { Modal } from "@/components/practice/modal";

/** Which part of the world each country is listed under. One that isn't here goes under "Elsewhere". */
const CONTINENTS = [
  { label: "Africa", codes: "DZ BW CM CI CD EG ET GH KE ML MA NG RW SN SO ZA SD TZ TN UG ZW" },
  { label: "Americas", codes: "AR BO BR CA CL CO CR CU DO EC GT HT JM MX PA PE TT US UY VE" },
  { label: "Asia and the Middle East", codes: "AF AM BD KH CN GE IN ID IR IQ IL JP JO KZ LB MY MM NP PK PS PH QA SA SG KR LK TW TH TR AE VN" },
  { label: "Europe", codes: "AT BE BG HR CZ DK FI FR DE GR HU IS IE IT NL NO PL PT RO RU RS ES SE CH UA GB" },
  { label: "Oceania", codes: "AU NZ" },
].map(({ label, codes }) => ({ label, codes: codes.split(" ") }));

const NAMES: Record<string, string> = { CI: "Ivory Coast", CD: "DR Congo", MM: "Myanmar", PS: "Palestine", TT: "Trinidad and Tobago", TR: "Turkey" };
const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => NAMES[code] ?? (/^[A-Z]{2}$/.test(code) ? (names.of(code) ?? code) : code);
export const flag = (code: string) => (/^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "");
export const COUNTRIES = CONTINENTS.flatMap((c) => c.codes).sort((a, b) => countryName(a).localeCompare(countryName(b)));

/** The filter: a button that says where you are, and a map of the choices behind it. */
export function CountryFilter({ value, counts, onChange }: { value: string; counts: Map<string, number>; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const close = () => { setOpen(false); setQuery(""); };
  const choose = (code: string) => { onChange(code); close(); };

  const groups = useMemo(() => {
    const words = query.trim().toLowerCase();
    const listed = new Set(CONTINENTS.flatMap((c) => c.codes));
    const rest = [...counts.keys()].filter((code) => code && !listed.has(code));
    return [...CONTINENTS, { label: "Elsewhere", codes: rest }]
      .map(({ label, codes }) => ({ label, codes: codes.filter((c) => counts.has(c) && (!words || countryName(c).toLowerCase().includes(words) || label.toLowerCase().includes(words))).sort((a, b) => countryName(a).localeCompare(countryName(b))) }))
      .filter((g) => g.codes.length);
  }, [counts, query]);
  const total = [...counts.keys()].filter(Boolean).length;

  return (
    <div className="flex items-center gap-1">
      <button type="button" className="md-country" aria-haspopup="dialog" aria-pressed={!!value} onClick={() => setOpen(true)}>
        {value ? <><span aria-hidden="true" className="text-2xl leading-none">{flag(value)}</span> {countryName(value)}</> : <>Every country <span className="tabular-nums opacity-75">{total}</span></>}
        <ChevronDown className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
      </button>
      {value && <button type="button" onClick={() => onChange("")} aria-label="Show every country" className="flex h-13 w-11 items-center justify-center rounded-full text-white/80 hover:text-white"><X className="h-5 w-5" /></button>}
      <Modal open={open} onClose={close} title="Where are they from?" hue="#FF7AB8" wide>
        <div className="p-4 pt-0 md:p-6 md:pt-0">
          <label className="md-search sticky top-3 z-10 -mt-5 shadow-[0_0_0_0.5rem_hsl(var(--card))]">
            <Search className="h-6 w-6 shrink-0 text-[#0D0D0D]" aria-hidden="true" />
            <input type="search" aria-label="Find a country" placeholder="Find a country" value={query} onChange={(e) => setQuery(e.target.value)} className="text-[#0D0D0D]"
              onKeyDown={(e) => { if (e.key === "Enter" && query.trim() && groups.length) choose(groups[0].codes[0]); }} />
          </label>
          {value && !query && <button type="button" className="md-room mt-5 bg-white! text-[#0D0D0D]" onClick={() => choose("")}>Every country</button>}
          {groups.map((g) => (
            <section key={g.label} className="mt-7">
              <h3 className="px-2 text-xl font-bold tracking-tight">{g.label}</h3>
              <ul className="mt-2 grid grid-cols-1 gap-x-2 sm:grid-cols-2">
                {g.codes.map((code) => (
                  <li key={code}>
                    <button type="button" className="md-place" aria-pressed={code === value} onClick={() => choose(code)}>
                      <span aria-hidden="true" className="text-2xl leading-none">{flag(code)}</span>
                      <span className="min-w-0 flex-1 truncate">{countryName(code)}</span>
                      <span className="tabular-nums opacity-75">{counts.get(code)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!groups.length && <p className="py-12 text-center text-xl font-bold">Nobody from there yet. You can add someone.</p>}
        </div>
      </Modal>
    </div>
  );
}
