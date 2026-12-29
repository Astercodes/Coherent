import { Redirect, useParams } from "wouter";
import { Home } from "./home";
import { Result } from "./result";
import { Run } from "./run";
import { useThoughts } from "./saved";
import "@/components/practice/practice.css";
import "@/components/practice/workbench.css";
import "./prism.css";

export default function Prism() {
  const { id } = useParams<{ id?: string }>();
  const thought = useThoughts().find((t) => t.id === id);
  if (!id) return <Home />;
  if (!thought) return <Redirect to="/prism" replace />;
  return thought.verdict ? <Result thought={thought} /> : <Run key={thought.id} thought={thought} />;
}
