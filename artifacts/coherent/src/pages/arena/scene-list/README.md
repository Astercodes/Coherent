# Arena scenes

One scene per line. `# room` says which arena the lines below it belong to; a new arena also gives its name and description: `# room | Name | Description`. The first four scenes of the older arenas are in `../data.ts` and `../more-rooms.ts`.

    Title | difficulty | minutes | place | What you read | What the AI is told | People

- Difficulty: `b` beginner, `i` intermediate, `a` advanced, `x` expert.
- Place: one of `SceneType` in `../data.ts`.
- People: `Name, role, f or m, manner`, with ` ; ` between them. Role: one of `ParticipantRole`. The manner also picks the face they start with (`restingFace`).
- A new arena also needs a colour and icon in `../look.tsx` and a group in `ROOM_GROUPS`.
- A scene in `meeting` also needs a suggested agenda in `../meeting/agendas.ts`.
- Renaming a scene changes its id. Saved sessions keep their own copy, so they aren't affected.
