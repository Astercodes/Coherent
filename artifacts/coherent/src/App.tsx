import { lazy, Suspense } from "react";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Redirect, Route, Router as WouterRouter, Switch } from "wouter";
import { PageErrorBoundary } from "@/components/layout/error-boundary";
import MainLayout from "@/components/layout/main-layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RequestError, SIGNED_OUT_EVENT, announce, wasAnnounced } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import Landing from "@/pages/landing";

const SignIn = lazy(() => import("@/pages/sign-in"));
const NotFound = lazy(() => import("@/pages/not-found"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Simulations = lazy(() => import("@/pages/simulations/index"));
const SimulationDetail = lazy(() => import("@/pages/simulations/detail"));
const SimulationSession = lazy(() => import("@/pages/simulations/session"));
const SimulationFeedback = lazy(() => import("@/pages/simulations/feedback"));
const Missions = lazy(() => import("@/pages/missions/index"));
const MissionDetail = lazy(() => import("@/pages/missions/detail"));
const Vault = lazy(() => import("@/pages/vault"));
const Dissector = lazy(() => import("@/pages/dissector"));
const Scenario = lazy(() => import("@/pages/scenario"));
const Portfolio = lazy(() => import("@/pages/portfolio"));
const Goals = lazy(() => import("@/pages/goals"));
const Arena = lazy(() => import("@/pages/arena"));
const Observatory = lazy(() => import("@/pages/observatory/index"));
const ObservatorySession = lazy(() => import("@/pages/observatory/session"));
const Models = lazy(() => import("@/pages/models"));
const ModelDetail = lazy(() => import("@/pages/models/profile"));
const Prism = lazy(() => import("@/pages/prism"));
const Writing = lazy(() => import("@/pages/writing"));
const Library = lazy(() => import("@/pages/library/index"));

const statusOf = (error: unknown) =>
  error instanceof RequestError ? error.status : ((error as { status?: number } | null)?.status ?? 0);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A 4xx answer won't change on a retry.
      retry: (failures, error) => failures < 2 && !(statusOf(error) >= 400 && statusOf(error) < 500),
      // Nothing to show means the page's error screen. A failed refresh keeps the old data.
      throwOnError: (error, query) => {
        if (statusOf(error) === 401) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
        return query.state.data === undefined;
      },
    },
  },
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      // A mutation with its own onError shows the problem in the page.
      if (!mutation.options.onError && !wasAnnounced(error)) announce(error);
    },
  }),
});

function PageLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-10 w-64 max-w-full" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

function Workspace() {
  const { state } = useAuth();
  if (state === "loading") return <div className="min-h-dvh bg-background" aria-busy="true" />;
  if (state !== "open" && state !== "signed_in") return <SignIn />;

  return (
    <MainLayout>
      <PageErrorBoundary>
        <Suspense fallback={<PageLoading />}>
          <Switch>
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/simulations" component={Simulations} />
            <Route path="/simulations/:id" component={SimulationDetail} />
            <Route path="/simulations/session/:id" component={SimulationSession} />
            <Route path="/simulations/session/:id/feedback" component={SimulationFeedback} />
            <Route path="/missions" component={Missions} />
            <Route path="/missions/:id" component={MissionDetail} />
            <Route path="/vault" component={Vault} />
            <Route path="/dissector" component={Dissector} />
            <Route path="/scenario" component={Scenario} />
            <Route path="/portfolio" component={Portfolio} />
            <Route path="/insights"><Redirect to="/dashboard" replace /></Route>
            <Route path="/goals" component={Goals} />
            <Route path="/prism/:id?" component={Prism} />
            <Route path="/arena" component={Arena} />
            <Route path="/writing" component={Writing} />
            <Route path="/writing/*" component={Writing} />
            <Route path="/observatory" component={Observatory} />
            <Route path="/observatory/:id" component={ObservatorySession} />
            <Route path="/models" component={Models} />
            <Route path="/models/:slug" component={ModelDetail} />
            <Route path="/library" component={Library} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </PageErrorBoundary>
    </MainLayout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/" component={Landing} />
            <Route>
              <AuthProvider>
                <Suspense fallback={<div className="min-h-dvh bg-background" />}>
                  <Workspace />
                </Suspense>
              </AuthProvider>
            </Route>
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
