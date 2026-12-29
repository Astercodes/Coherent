import { Redirect, useParams } from "wouter";
import { Drill } from "./drill";
import { Home } from "./home";
import { Result } from "./result";
import { Run } from "./run";
import { useThoughts } from "./saved";
import "./prism.css";

export default function Prism() {
  const { id } = useParams<{ id?: string }>();
  const thought = useThoughts().find((t) => t.id === id);
  if (!id) return <Home />;
  if (id === "drill") return <Drill />;
  if (!thought) return <Redirect to="/prism" replace />;
  return thought.verdict ? <Result key={thought.id} thought={thought} /> : <Run key={thought.id} thought={thought} />;
}
