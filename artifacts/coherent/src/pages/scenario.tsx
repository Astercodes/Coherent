import { PageHeader } from "@/components/layout/page-header";
import { Link } from "wouter";
import { useState } from "react";
import { useSearchScenario } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Compass, Zap, BookOpen } from "lucide-react";
import { ScenarioSearchResult } from "@workspace/api-client-react";

export default function ScenarioSearch() {
  const [situation, setSituation] = useState("");
  const search = useSearchScenario();
  const [result, setResult] = useState<ScenarioSearchResult | null>(null);

  const handleSearch = () => {
    if (!situation.trim()) return;
    search.mutate({
      data: { situation }
    }, {
      onSuccess: (data) => {
        setResult(data);
      }
    });
  };

  return (
    <div className="space-y-8 pb-8">
      <PageHeader title="Scenario Search" description="Describe a conversation you have coming up, and get a plan: what to open with, which patterns to use, and in what order." />

      <div className="relative">
        <Textarea
          aria-label="Your situation"
          placeholder="e.g. I need to ask for a raise but my manager is very numbers-driven and the company missed targets last quarter..."
          className="min-h-[180px] resize-none text-lg p-6 pb-20 rounded-2xl bg-card"
          value={situation}
          onChange={e => setSituation(e.target.value)}
        />
        <Button 
          size="lg"
          className="absolute bottom-4 right-4"
          onClick={handleSearch}
          disabled={!situation.trim() || search.isPending}
        >
          {search.isPending ? "Planning…" : "Plan it"}
        </Button>
      </div>

      {result && (
        <div className="mt-12 space-y-8 animate-in fade-in slide-in-from-bottom-8">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-card border-border md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Compass className="w-5 h-5 text-primary" />
                  Your plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 bg-muted/50 border border-border rounded-lg font-mono text-sm text-secondary font-semibold">
                  {result.strategySequence}
                </div>
                
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Step by step</h4>
                  {result.stepByStepGuide.map((step, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                        {i + 1}
                      </div>
                      <p className="text-sm text-foreground/90 pt-1">{step}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="bg-card border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">Tone</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{result.toneSuggestion}</div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground">
                    <BookOpen className="w-4 h-4 text-secondary" />
                    Words to use
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {result.vocabularySuggestions.map(word => (
                      <Badge key={word} variant="secondary" className="bg-muted border-none font-medium">
                        {word}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card className="bg-card border-border overflow-hidden">
            <div className="bg-primary/5 px-6 py-4 border-b border-primary/10 flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              <h3 className="font-bold text-lg">Patterns to use</h3>
            </div>
            <CardContent className="p-0">
              <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
                {result.recommendedPatterns.map((pattern) => (
                  <div key={pattern.id} className="p-6 space-y-3">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-lg">{pattern.name}</h4>
                      <Badge variant="outline" className="text-[11px] uppercase">{pattern.difficulty}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{pattern.description}</p>
                    <div className="p-2 bg-muted rounded text-xs font-mono border border-border">
                      {pattern.formula}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="bg-muted/30 p-6 flex justify-center border-t border-border">
              <Button asChild size="lg">
                <Link href="/simulations">Rehearse a similar conversation</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}
