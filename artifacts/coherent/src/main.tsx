import "@fontsource-variable/urbanist";
import { createRoot } from "react-dom/client";
import App from "./App";
import { reloadWhenStale } from "./lib/stale-page";
import "./index.css";

reloadWhenStale();
createRoot(document.getElementById("root")!).render(<App />);
