import { useGetMission, useCompleteMission } from "@workspace/api-client-react";
import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Target, Clock, BookOpen, AlertCircle } from "lucide-react";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MissionCompletionOutcome } from "@workspace/api-client-react";

export default function MissionDetail() {
  const { id } = useParams();
  const missionId = id ? parseInt(id, 10) : 0;
  
  const { data: mission, isLoading } = useGetMission(missionId);

  const completeMission = useCompleteMission();
  
  const [outcome, setOutcome] = useState<MissionCompletionOutcome>("successful");
  const [whatHappened, setWhatHappened] = useState("");
  const [whatYouSaid, setWhatYouSaid] = useState("");
  const [reflection, setReflection] = useState("");

  const handleSubmit = () => {
    if (!missionId) return;
    completeMission.mutate({
      id: missionId,
      data: {
        outcome,
        whatHappened,
        whatYouSaid,
        reflection
      }
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-10 w-64 mb-2" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!mission) return null;

  if (completeMission.data) {
    const { score, feedback, patternsUsed } = completeMission.data;
    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-8">
        <section className="relative overflow-hidden rounded-3xl bg-secondary p-6 text-secondary-foreground md:p-10">
          <div className="bg-grid absolute inset-0" />
          <div className="relative">
            <p className="font-semibold">Mission logged</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-balance md:text-4xl">{mission.title}</h1>
            <p className="mt-8 text-8xl font-bold leading-none tracking-tight tabular-nums">{score}</p>
            <p className="mt-6 max-w-xl text-lg font-medium text-pretty">{feedback}</p>
          </div>
        </section>
        {patternsUsed.length > 0 && (
          <p className="text-muted-foreground">
            Patterns you used: <span className="font-semibold text-foreground">{patternsUsed.join(", ")}</span>
          </p>
        )}
        <Button asChild size="lg">
          <Link href="/missions">Pick another mission</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-8">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-secondary/10 text-secondary border-none text-sm capitalize">{mission.category}</Badge>
          <div className="flex items-center gap-1 text-sm text-muted-foreground font-medium">
            <Clock className="w-4 h-4" />
            {mission.estimatedMinutes} min
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-balance">{mission.title}</h1>
        <p className="text-lg text-muted-foreground">{mission.description}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Objectives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {mission.objectives.map((obj, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <span className="text-foreground/90">{obj}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-secondary" />
              Patterns to try
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {mission.recommendedPatterns.map((pattern, i) => (
                <Badge key={i} variant="outline" className="bg-muted text-muted-foreground border-border">
                  {pattern}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border mt-8 overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-primary" />
            How did it go?
          </CardTitle>
          <CardDescription>Once you have done it for real, write down what happened. You get a score and one thing to change.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="outcome" className="text-sm font-medium">Outcome</label>
            <Select value={outcome} onValueChange={(v: any) => setOutcome(v)}>
              <SelectTrigger id="outcome">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="successful">Successful</SelectItem>
                <SelectItem value="partial">Partly successful</SelectItem>
                <SelectItem value="unsuccessful">Not this time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label htmlFor="happened" className="text-sm font-medium">What happened?</label>
            <Textarea
              id="happened"
              placeholder="Describe the context and how the situation unfolded..."
              value={whatHappened}
              onChange={e => setWhatHappened(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="said" className="text-sm font-medium">What did you say?</label>
            <Textarea
              id="said"
              placeholder="Try to remember your exact phrasing..."
              value={whatYouSaid}
              onChange={e => setWhatYouSaid(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="reflection" className="text-sm font-medium">Reflection</label>
            <Textarea
              id="reflection"
              placeholder="What worked well? What would you do differently next time?"
              value={reflection}
              onChange={e => setReflection(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="bg-muted/30 pt-6 border-t border-border">
          <Button
            size="lg"
            className="w-full"
            onClick={handleSubmit}
            disabled={completeMission.isPending || !whatHappened || !whatYouSaid}
          >
            {completeMission.isPending ? "Scoring…" : "Submit report"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
