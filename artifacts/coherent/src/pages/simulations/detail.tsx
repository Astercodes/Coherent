import { useGetSimulation, useCreateSimulationSession } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Clock, Play } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { NewSimulationSessionDifficulty, NewSimulationSessionTone } from "@workspace/api-client-react";

export default function SimulationDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const simId = id ? parseInt(id, 10) : 0;
  
  const { data: sim, isLoading } = useGetSimulation(simId);

  const createSession = useCreateSimulationSession();
  
  const [tone, setTone] = useState<NewSimulationSessionTone>("neutral");
  const [chosenDifficulty, setDifficulty] = useState<NewSimulationSessionDifficulty>();
  const difficulty = chosenDifficulty ?? sim?.difficulty ?? "intermediate";

  const handleStart = () => {
    createSession.mutate({
      data: {
        simulationId: simId,
        tone,
        difficulty
      }
    }, {
      onSuccess: (session) => {
        setLocation(`/simulations/session/${session.id}`);
      }
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-10 w-64 mb-2" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!sim) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-8">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-primary/10 text-primary border-none text-sm capitalize">{sim.category.replace("_", "-")}</Badge>
          <div className="flex items-center gap-1 text-sm text-muted-foreground font-medium">
            <Clock className="w-4 h-4" />
            {sim.estimatedMinutes} min
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-balance">{sim.title}</h1>
        <p className="text-lg text-muted-foreground">{sim.description}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {sim.tags.map(tag => (
          <Badge key={tag} variant="secondary" className="bg-secondary/10 text-secondary border-none px-3 py-1 text-sm">
                        {tag}
          </Badge>
        ))}
      </div>

      <Card className="bg-card border-border mt-8 overflow-hidden">
        <CardHeader>
          <CardTitle>Set up your session</CardTitle>
          <CardDescription>Choose who you will be talking to.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="tone" className="text-sm font-medium">Their tone</label>
            <Select value={tone} onValueChange={(v: any) => setTone(v)}>
              <SelectTrigger id="tone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="casual">Casual & Relaxed</SelectItem>
                <SelectItem value="neutral">Neutral & Professional</SelectItem>
                <SelectItem value="formal">Formal & Strict</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <label htmlFor="difficulty" className="text-sm font-medium">Difficulty</label>
            <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
              <SelectTrigger id="difficulty">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner (Forgiving)</SelectItem>
                <SelectItem value="intermediate">Intermediate (Standard)</SelectItem>
                <SelectItem value="advanced">Advanced (Challenging)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
        <CardFooter className="bg-muted/30 pt-6 border-t border-border">
          <Button 
            className="w-full text-lg py-6" 
            onClick={handleStart}
            disabled={createSession.isPending}
          >
            {createSession.isPending ? "Starting…" : (
              <>
                <Play fill="currentColor" />
                Start the conversation
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
