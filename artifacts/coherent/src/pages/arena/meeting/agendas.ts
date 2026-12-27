import type { MeetingSetup } from "./types";

const decide = (title: string) => ({ title, kind: "decide" as const });
const discuss = (title: string) => ({ title, kind: "discuss" as const });

/** The agenda each scene suggests, by scene id. `name` is one of its participants. */
export const AGENDAS: Record<string, MeetingSetup> = {
  "meeting-team": {
    minutes: 10,
    agenda: [decide("Rebuild the checkout, or patch it?"), decide("What ships in the March release"), discuss("How we settle technical disagreements")],
    held: { name: "Jordan Design", what: "In last week's customer tests, five out of six people gave up at the address form, which neither the rebuild nor the patch touches." },
  },
  "meeting-crossfunc": {
    minutes: 10,
    agenda: [decide("What we tell Northwind about the missing export feature"), decide("The one feature engineering builds next"), discuss("How Sales checks before promising a date")],
    held: { name: "Marketing Li", what: "An email announcing the export feature is already scheduled to go to 40,000 customers on Thursday." },
  },
  "meeting-crisis": {
    minutes: 5,
    agenda: [decide("Roll back last night's release, or fix it live?"), decide("What we tell customers, and who tells them"), discuss("How we stop this happening again")],
    held: { name: "DevOps Kim", what: "The backup check was skipped before last night's release, so rolling back could lose two hours of customer orders." },
  },
  "meeting-strategy": {
    minutes: 10,
    agenda: [decide("Our one priority for Q3"), decide("What we stop doing to pay for it"), discuss("Whether hiring stays frozen")],
    held: { name: "CFO Singh", what: "The company's largest customer has said it won't renew, so there will be about 15 percent less to spend in Q3 than everyone assumes." },
  },
};
