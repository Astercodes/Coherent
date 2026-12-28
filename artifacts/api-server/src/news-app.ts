import { Router } from "express";
import { createApp } from "./create-app";
import newsRouter from "./routes/news";

/** Only the news. It needs no database, and its slow searches don't hold up the rest. */
export default createApp(Router().use("/news", newsRouter), { database: false });
