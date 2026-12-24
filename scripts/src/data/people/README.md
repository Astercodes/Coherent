# People

The starter models, by country. Each file has one section per country (`# NG`, an ISO 3166 code), then one line per person:

    Name|room|who they are|how they speak|technique,technique

- `room` is `pol`, `biz`, `act`, `med`, `tho`, `fai`, `spo`, `ent`, `hea`, `edu` or `com`.
- Techniques are keys from `../techniques.ts`.
- At most 20 people per country, counting the 30 detailed profiles in `../../seed-profiles.ts`.
- Real people and checked facts only. A country with fewer than 20 is fine.
