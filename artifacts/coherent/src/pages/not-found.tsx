import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="text-gradient-primary text-8xl font-bold tracking-tight">404</p>
      <h1 className="mt-4 text-2xl font-bold">This page doesn't exist</h1>
      <p className="mt-2 text-muted-foreground">The link may be old, or the address may have a typo.</p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Go to the dashboard</Link>
      </Button>
    </div>
  );
}
