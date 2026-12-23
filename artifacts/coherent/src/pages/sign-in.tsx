import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { Logo } from "@/components/brand/logo";
import { Rings } from "@/components/brand/rings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <div className="flex flex-col p-6 md:p-10">
        <Link href="/" className="self-start rounded-lg">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
      </div>
      <div className="relative hidden overflow-hidden bg-primary text-background lg:block">
        <div className="bg-grid absolute inset-0" />
        <Rings className="absolute -bottom-40 -right-40 h-[640px] w-[640px] text-secondary" />
        <p className="relative max-w-md p-16 text-5xl font-bold leading-[1.05] tracking-tight text-balance">
          Practice the conversation before it counts.
        </p>
      </div>
    </div>
  );
}

export default function SignIn() {
  const { state, missing, signIn, retry } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (state === "not_configured") {
    return (
      <Panel>
        <h1 className="text-3xl font-bold tracking-tight">Almost ready</h1>
        <p className="mt-3 text-muted-foreground">
          The site is live, but the workspace needs these settings before it can open:
        </p>
        <ul className="mt-4 space-y-2">
          {missing.map((name) => (
            <li key={name} className="rounded-xl bg-card px-4 py-3 font-mono text-sm">{name}</li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">Add them in the Vercel project, then redeploy. The README has the steps.</p>
      </Panel>
    );
  }

  if (state === "unreachable") {
    return (
      <Panel>
        <h1 className="text-3xl font-bold tracking-tight">Coherent isn't responding</h1>
        <p className="mt-3 text-muted-foreground">Check your connection, then try again.</p>
        <Button onClick={retry} className="mt-6 self-start">Try again</Button>
      </Panel>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <h1 className="text-3xl font-bold tracking-tight">Open your workspace</h1>
      <p className="mt-2 text-muted-foreground">Enter the workspace password.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <input type="text" name="username" value="coherent" autoComplete="username" readOnly hidden />
        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">Password</label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "password-error" : undefined}
            className="h-12"
          />
          {error && <p id="password-error" role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy || !password}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Panel>
  );
}
