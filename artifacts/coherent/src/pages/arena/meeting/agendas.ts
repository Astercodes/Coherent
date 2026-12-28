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
  "meeting-sprint-retrospective": {
    minutes: 10,
    agenda: [discuss("Why the sprint failed"), decide("The one thing we change next sprint"), decide("How late changes get approved")],
    held: { name: "Bola Adeyinka", what: "The late changes were ordered directly by the head of sales, who told Bola to keep it quiet." },
  },
  "meeting-project-kick-off": {
    minutes: 10,
    agenda: [decide("What done means for this project"), decide("The launch date"), discuss("Who does what")],
    held: { name: "Client Lead Paula", what: "Her company has already sold tickets for a launch event five weeks from now." },
  },
  "meeting-the-budget-meeting": {
    minutes: 15,
    agenda: [decide("Where the ten percent comes from"), decide("What we protect, whatever happens"), discuss("How we tell our teams")],
    held: { name: "Operations Head Wes", what: "One warehouse has stood half empty since spring, and he hasn't told anyone because closing it would cost him staff." },
  },
  "meeting-client-status-meeting": {
    minutes: 10,
    agenda: [discuss("Where the project stands"), decide("A new delivery date"), decide("How we report progress from now on")],
    held: { name: "Renata Lopes", what: "Her own team sent the final requirements three weeks late, and her boss doesn't know." },
  },
  "meeting-the-remote-meeting": {
    minutes: 10,
    agenda: [decide("New hours for customer support"), decide("Who covers the first weekend"), discuss("How we run these calls")],
    held: { name: "Ximena Ruiz", what: "Her figures show that almost no customers call in the early hours Trevor wants to cover. Most of the missed calls come on Sunday evening." },
  },
  "meeting-volunteer-board-meeting": {
    minutes: 10,
    agenda: [decide("What we cut from the festival"), decide("Who runs the food stalls"), discuss("Finding more volunteers")],
    held: { name: "Marta Bielski", what: "She is exhausted and has decided to resign from the board the day after the festival." },
  },
  "meeting-choosing-a-supplier": {
    minutes: 10,
    agenda: [decide("Which supplier we choose"), discuss("The risks of each bid"), decide("What we check before signing")],
    held: { name: "Lionel Grey", what: "One of the two bidders is his cousin's firm. If asked directly whether anyone has a connection, he admits it." },
  },
  "meeting-merging-two-teams": {
    minutes: 15,
    agenda: [decide("Whose process we use from Monday"), decide("Who leads the joined team"), discuss("What each team is afraid of losing")],
    held: { name: "Dwayne Harper", what: "Two of his best people have job offers elsewhere and will leave if they feel taken over." },
  },
  "meeting-strategy": {
    minutes: 10,
    agenda: [decide("Our one priority for Q3"), decide("What we stop doing to pay for it"), discuss("Whether hiring stays frozen")],
    held: { name: "CFO Singh", what: "The company's largest customer has said it won't renew, so there will be about 15 percent less to spend in Q3 than everyone assumes." },
  },
};
