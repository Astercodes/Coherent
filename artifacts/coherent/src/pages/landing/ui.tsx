import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

export const button =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold transition-colors duration-200";

export function OpenApp({ className, children = "Start practicing" }: { className?: string; children?: string }) {
  return (
    <Link href="/dashboard" className={cn(button, className)}>
      {children} <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

/** A link to one feature. It takes the colour of the text around it. */
export function FeatureLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="group -my-2 inline-flex min-h-11 items-center gap-2 rounded font-bold underline decoration-2 underline-offset-4">
      {children}
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

export function SectionTitle({ children, intro, className }: { children: ReactNode; intro?: string; className?: string }) {
  return (
    <div className={className}>
      <h2 className="max-w-4xl text-4xl font-bold leading-[1.02] tracking-tight text-balance md:text-6xl">{children}</h2>
      {intro && <p className="mt-5 max-w-2xl text-lg text-pretty opacity-80 md:text-xl">{intro}</p>}
    </div>
  );
}

/** A row of choices where one is always on. */
export function Choices({
  label, options, active, onChange, on, off, className,
}: {
  label: string;
  options: string[];
  active: number;
  onChange: (index: number) => void;
  on: string;
  off: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="group" aria-label={label}>
      {options.map((option, i) => (
        <button
          key={option}
          onClick={() => onChange(i)}
          aria-pressed={active === i}
          className={cn("min-h-11 rounded-full px-4 text-sm font-semibold transition-colors duration-200", active === i ? on : off)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
