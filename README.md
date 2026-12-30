# Coherent

Practice the conversation before it counts. Coherent plays the other person in a hard conversation, scores what you said, and keeps the lines that work.

## What's here

| Folder | What it is |
| --- | --- |
| `artifacts/coherent` | The website: landing page and app (React, Vite, Tailwind) |
| `artifacts/api-server` | The API (Express) |
| `lib/db` | Database tables and migrations (Postgres, Drizzle) |
| `lib/api-spec` | The API description. `pnpm --filter @workspace/api-spec codegen` regenerates `lib/api-zod` and `lib/api-client-react` |
| `lib/integrations-openai-ai-*` | AI text and voice |
| `lib/lenses` | The 500 mental models and frameworks Prism uses |
| `lib/world-desks` | Every place and topic World News covers |
| `scripts` | Database setup, starter content, and the Vercel build |

## Run it on your computer

You need Node.js 22, pnpm and a Postgres database.

```sh
pnpm install
cp .env.example .env   # then fill it in
pnpm setup-db          # creates the tables and adds the starter content
pnpm dev               # http://localhost:5173
```

`pnpm typecheck` checks the types, and `pnpm build` builds everything.

## Deploy to Vercel

`vercel.json` holds the build settings, so importing the repository is enough. Then, in the Vercel project:

1. **Storage**: add a Postgres database, such as Neon, and connect it to the project. This sets `DATABASE_URL`. Until then the site runs on a temporary built-in database: everything works, but what people add is lost whenever Vercel restarts the server.
2. Sign-in is off for now, so anyone with the address can use the workspace. To turn it on, add `APP_PASSWORD` and `REQUIRE_SIGN_IN=true` in **Settings > Environment Variables**.
3. Text and voice run on Vercel's AI Gateway and its credits, with no key to add. Top the credits up under **AI Gateway** in Vercel when they run out. `OPENAI_API_KEY` is optional: with it, text and transcription go straight to OpenAI, and the Arena's characters use OpenAI's voices if the gateway's can't be reached.
4. **Redeploy**. Each production deployment updates the tables, fills in starter content where a table is empty, and adds any new missions.

## Good to know

- One deployment is one workspace. Everyone who can open it shares the same Vault, goals and scores.
- Arena sessions are the exception. Each visitor's are kept in their own browser, so they are private and outlast the server, but don't follow anyone to another device.
- So is the Writers' Room (`artifacts/coherent/src/pages/writing`, with its briefs in `briefs/*.txt`). Drafts and the word bank are kept only in the visitor's browser.
- So is Prism. What people think through is kept only in their own browser. The server gets it with each request, for the AI, and stores none of it.
- World News (in the Arena) opens on the day's news for any place or sector, found on the live web through the AI Gateway. Vercel keeps each search for three hours, so everyone who asks for the same news shares it. When you ask the people in the room something they weren't briefed on, they look it up while you talk.
- Uploads are kept in the database, up to 25 MB each.
