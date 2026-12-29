/**
 * The mental models and frameworks behind Prism. One line each:
 *   Name | what it says | what it asks you | an example | where it misleads
 * A lens is known by its name, so renaming one drops it from what people have saved.
 * Give a new one an icon in the app's pages/prism/icons.ts.
 */
export const LIST: Record<string, string> = {
  basics: `
First Principles | Strip a thing down to what you know is true, and build up again from there. | What here do you know to be true, and what are you only repeating? | Asking what a battery is made of and what those parts cost, instead of what batteries usually sell for. | You can spend a week rebuilding what everyone already worked out.
Inversion | Turn it round. Work out how to fail, then don't do that. | If you wanted this to go badly wrong, what would you do? | Instead of asking how to have a good meeting, list everything that ruins one. | Avoiding every mistake isn't the same as doing something good.
Five Whys | Keep asking why until you reach a cause you can fix. | Why is that so? And why is that? | The report was late because the data was late, because one person collects it by hand. | Real problems often have several causes, and this follows only one.
Occam's Razor | When two explanations fit equally well, start with the one that assumes less. | What is the simplest story that explains all of this? | They probably didn't reply because they were busy, not because of a plan against you. | Simple isn't the same as true. It is only the better place to start.
Map and Territory | Your picture of a thing is not the thing. | What does your picture of this leave out? | A CV is a map of a person. The person can still surprise you. | You can't act without a map, so doubting every one gets you nowhere.
Steelman | Argue against the best version of the other view, not the weakest. | What would the smartest person who disagrees with you say? | Before cutting a budget, make the case for it better than its owner would. | Some views don't get better however kindly you put them.
Issue Tree | Split a big question into smaller ones that don't overlap and leave no gaps. | Which smaller questions, once answered, would settle this one? | Profit is down: is it fewer sales, lower prices or higher costs? | A tidy tree can hide how the branches affect each other.
Reframing | Change the question, and different answers appear. | Are you sure this is the right question? | From "how do we speed up the lift?" to "how do we make the wait less dull?" | It can be a clever way to dodge the question you were asked.
Circle of Competence | Know where your real knowledge stops. | How much of this do you know from having done it? | A great surgeon can still be a poor judge of restaurants to invest in. | Stay inside it for ever, and it never grows.
Falsification | A belief worth holding is one that could be proved wrong. | What would you have to see to admit you're wrong? | "This diet works" means little until you say what result would show it doesn't. | Some things that matter can't be tested before you have to choose.
`,
  ahead: `
Second-Order Thinking | Every result has results of its own. Ask what happens next, and then what. | And then what? And after that? | A discount wins customers this month, and teaches them to wait for the next one. | Go far enough and you're writing fiction.
Premortem | Imagine it has already failed, then explain why. | It's a year from now and this went badly. What happened? | Before the launch, everyone writes the story of how it flopped. | Done at the wrong time, it only makes people nervous.
10-10-10 | Ask how you'll feel in ten minutes, ten months and ten years. | How will you feel about this in ten years? | An awkward talk hurts for ten minutes. Not having it can hurt for ten months. | You're bad at guessing how you'll feel, like everyone is.
Regret Minimisation | Look back from the end of your life, and choose what you'd regret less. | Looking back at eighty, which choice would you wish you'd made? | Trying and failing at the business may sting less than never having tried. | An imagined eighty-year-old is always braver than you and never pays your rent.
One-Way and Two-Way Doors | Some choices can be undone. Make those fast, and take your time over the rest. | If this turns out wrong, how hard is it to go back? | Changing a logo is a two-way door. Selling the company isn't. | Two-way doors have a way of closing while you look around.
Opportunity Cost | The price of anything is the best thing you give up for it. | What are you saying no to by saying yes to this? | A free evening event costs the evening. | Count every path not taken, and you'll never enjoy the one you're on.
Compounding | Small gains that build on each other become enormous, given time. | What happens if you do this every week for five years? | Ten pages a day is a shelf of books a year. | Debts and bad habits compound too.
Backcasting | Start from the future you want, and walk back to today. | If this had worked out, what must have happened just before? | To run a marathon in October, what must be true in July? | It assumes you know which future you want.
Scenario Planning | Prepare for several futures instead of betting on one. | What would you do if the opposite of what you expect happens? | A shop plans for a busy summer, a slow one and a flood. | It's easy to write three stories that are all the same one.
Chesterton's Fence | Don't take something down until you know why it was put up. | Why is it the way it is now, and who wanted that? | That odd rule at work may be there because of the one time it went wrong. | Some fences really are just old.
`,
  odds: `
Base Rates | Start with how often this happens to people in general. Then adjust for you. | Out of a hundred people who tried this, how many got what they wanted? | Most new restaurants struggle. Begin there, then ask why yours is different. | Choose the wrong hundred people, and the number means nothing.
Bayesian Updating | Let each new fact move your belief a little, not all the way and not at all. | How much should this one fact change your mind? | One bad review moves you slightly. Forty of them should move you a lot. | It can't help if you start out completely certain.
Expected Value | Weigh each outcome by how likely it is. | If you made this choice a hundred times, how would you come out? | A small chance of a big win can beat a sure small one. | You only get to live it once, and you can't average your way out of ruin.
Margin of Safety | Leave room for being wrong. | How wrong can you be before this breaks? | If the trip takes an hour, leave ninety minutes. | Too much room, and you never commit to anything.
Black Swan | The rare event nobody planned for can matter more than everything you did plan. | What unlikely thing would change everything here? | A whole industry of travel plans met one virus. | You can't prepare for all of them, only be harder to break.
Regression to the Mean | After something extreme, expect something ordinary. | Was that result skill, or an unusually good or bad day? | The team had its best month ever. The next one will probably be lower, whatever you do. | Things do sometimes change for good.
Asymmetric Bets | Look for choices where you can lose a little and win a lot. | What's the most you could lose, and the most you could gain? | Sending one bold email costs five minutes. | A hundred small losses still add up.
Kelly Criterion | However good the bet, never stake so much that losing would end the game. | How much of yourself are you putting on this one thing? | Move some of your savings into the idea, not all of them. | It needs odds you rarely know, so use it as a warning and not a sum.
Survivorship Bias | You only hear from the ones who made it. | Who tried this and isn't around to tell you? | Famous dropouts are famous. The others don't get interviewed. | Survivors can still teach you something.
Fermi Estimate | Break a number you don't know into ones you can guess. | Roughly, how big is this? To the nearest ten times? | How many haircuts does this town need a week? People, times cuts a year, divided by 52. | A row of bad guesses can look like maths.
`,
  evidence: `
Hume's Razor | The bigger the claim, the stronger the proof it needs. | How surprising is this, and is your evidence as strong as that? | "I ate lunch" needs no proof. "I met a ghost at lunch" does. | Held too tightly, it lets you ignore anything new.
Correlation and Causation | Two things that move together may share a cause, or none. | What else could make both of these true? | Ice cream sales and drownings rise together. The cause is summer. | Sometimes one thing really does cause the other, and waiting for proof costs lives.
Control Group | To know what something did, compare it with not doing it. | What would have happened if you'd done nothing? | Most colds get better after the remedy, and most get better without it. | Life seldom gives you a second copy of yourself.
Source Check | Ask who is telling you this, how they know and what they gain. | Who told you this, and what do they get if you believe it? | A mattress seller's study of mattresses. | People with something to gain can still be right.
Triangulation | Trust a thing more when different kinds of evidence agree. | Do three sources that don't know each other say the same thing? | The numbers, the customers and the staff all point to the same problem. | Three people who read the same article are one source.
Goodhart's Law | Once a measure becomes a target, it stops being a good measure. | Are you chasing the number, or the thing the number stood for? | Pay by the line of code, and you'll get a great many lines. | Without any measure, you're just guessing.
Signal and Noise | Most of what changes from day to day means nothing. | Would you still notice this if you only looked once a month? | Weighing yourself every hour tells you about water, not weight. | Real changes look like noise at first.
Absence of Evidence | Not finding something only counts if you looked where it would be. | If this were true, what would you expect to see that you don't? | Nobody has complained. Have you asked? | Used badly, it can make any claim impossible to refute.
Thought Experiment | Change one thing in your head, and see what happens to your answer. | If one fact were different, would you still say that? | Would you still want the job if nobody could ever know you had it? | Your imagination plays along with what you already believe.
Socratic Questioning | Keep asking what you mean and how you know. | What exactly do you mean by the most important word in your answer? | "I want success." What would you be doing on a successful Tuesday? | Question everything at once, and there's nothing left to stand on.
`,
  mind: `
Confirmation Bias | You notice what agrees with you, and explain away what doesn't. | What have you seen that doesn't fit, and what did you tell yourself about it? | Once you want the car, every review seems to praise it. | Knowing its name doesn't make you immune.
Sunk Cost | What you've already spent is gone either way. Only what's ahead counts. | If you were starting fresh today, would you still choose this? | Finishing a bad film because you paid for the ticket. | Sometimes you're nearly there, and quitting is the waste.
Loss Aversion | Losing hurts more than winning the same amount feels good. | If you didn't have this already, how much would you pay to get it? | People keep things they'd never buy again. | Some losses really are worse than the matching gain is good.
Availability | What comes to mind easily feels common, even when it's rare. | Is this likely, or just easy to picture? | One plane crash on the news, and driving feels safer than it is. | Vivid memories are sometimes vivid for a good reason.
Anchoring | The first number you hear pulls every number after it. | Where did your starting point come from? | The first price asked shapes the whole negotiation. | You need some starting point. Choose it yourself.
Dunning-Kruger Effect | Knowing a little can feel like knowing a lot. | What would an expert see here that you can't? | Two weeks of chess, and you're sure you're good at it. | It's often used to insult people, and rarely on yourself.
Status Quo Bias | Doing nothing feels like it isn't a choice. It is. | If someone else set your life up this way, would you leave it as it is? | Staying in a contract because leaving takes a phone call. | What you have may be what you'd choose anyway.
Planning Fallacy | Things take longer than you think, even when you allow for that. | How long did it take the last time you did something like this? | The weekend shelf that took three weekends. | Allow for everything, and the plan becomes an excuse.
Fundamental Attribution Error | You judge others by their character, and yourself by your circumstances. | What might be going on for them that you can't see? | They're late because they're careless. You're late because of traffic. | Some people really are careless.
Hot and Cold States | You decide differently when you're angry, tired, hungry or in love. | What are you feeling right now, and would you say this tomorrow morning? | The email you're glad you left in drafts. | Strong feelings also carry information.
`,
  tradeoffs: `
Pareto Principle | A few causes usually make most of the difference. | Which small part of this matters most? | Two of your ten customers bring in most of the money. | The other part may be what keeps the first one working.
Marginal Thinking | Don't ask if a thing is good. Ask if a bit more of it is. | What would one more hour, or one more pound, on this get you? | The first coffee helps. The fifth doesn't. | Small steps can walk you somewhere you'd never have agreed to go.
Diminishing Returns | After a point, each extra effort gives you less. | Are you past the point where more is worth it? | The tenth edit of an email nobody will reread. | In a few fields, the last one per cent is everything.
Satisficing | Decide what's good enough, and take the first thing that is. | What would be good enough, and do you already have it? | A flat that meets your five needs, not the best flat in the city. | Set the bar too low, and you'll live there.
Eisenhower Matrix | Urgent and important are different things. | Is this important, or is it only loud? | The ringing phone wins over the exercise you keep putting off. | Some loud things are loud because they're on fire.
Comparative Advantage | Do what you give up least to do, even if you're better at everything. | Is this the best use of you, or could someone else do it? | A lawyer who types fast should still hire someone to type. | People aren't units, and some work is worth doing for its own sake.
Skin in the Game | Trust advice more when the person giving it pays for being wrong. | Who pays if this goes wrong? | A cook who eats their own cooking. | People with a lot to lose can also be too scared to see clearly.
Theory of Constraints | A chain is as strong as its weakest link, so work on that one. | What one thing is holding everything else back? | More adverts won't help if nobody answers the phone. | Fix it, and the weak link moves somewhere else.
Weighted Decision Matrix | List what matters, say how much, and score each choice. | What are your top three needs, in order? | Three job offers, scored on pay, learning and distance. | You can quietly change the weights until your favourite wins.
Hell Yes or No | If it isn't a clear yes, let it be a no. | If this were tomorrow morning, would you be glad you'd agreed? | A talk six months away that you'd dread the night before. | It suits people with plenty of offers, and few of us start there.
`,
  systems: `
Feedback Loops | What comes out goes back in, and things grow, shrink or settle. | What does this make more of, which then makes more of this? | Fewer passengers, so fewer buses, so fewer passengers. | Loops run out of road, so few grow for ever.
Leverage Points | A small push in the right place moves the whole system. | Where would the smallest change make the biggest difference? | Moving the fruit to eye level beats a poster about fruit. | People often find the right point and push it the wrong way.
Bottlenecks | The slowest step sets the speed of everything. | Where does everything pile up and wait? | Ten writers, one editor, and a queue. | Speeding up any other step only makes the pile bigger.
Emergence | Groups do things that none of their members intend. | What would happen if everyone did this? | Nobody plans a traffic jam. | It's tempting to say "it's the system" and let everyone off.
Critical Mass | Nothing much happens, and then everything does. | How close is this to the point where it carries itself? | A party with six people is awkward, and with twenty it runs itself. | "Nearly there" is what every failing project says.
Unintended Consequences | Every fix makes something else happen too. | Who will change what they do because of this, and how? | Pay people for each rat they catch, and some will breed rats. | Something will always go wrong, and that isn't a reason to do nothing.
Entropy | Left alone, things fall apart. Order takes work. | Who will look after this once the excitement is over? | The shared kitchen, a week after the new rules. | Some mess is harmless, and tidying it costs more than it's worth.
Antifragility | Some things get stronger from small shocks. | Would a bit of trouble break this, or improve it? | Muscles need strain. Glasses don't. | What makes the whole stronger can hurt the people in it.
Network Effects | Some things become more useful with each person who joins. | Is this worth more to you when others do it too? | One telephone is useless. | It locks people into things that are worse than what they could have.
Iceberg Model | Under every event is a pattern, and under that is a way of thinking. | Is this a one-off, or the third time this year? | One person quits. Then you see that everyone leaves that team. | Go deep enough and nothing is anyone's job to fix today.
`,
  people: `
Incentives | Show me what people are rewarded for, and I'll show you what they'll do. | What does everyone here gain, including you? | Someone paid per sale will sell you more than you need. | People also act out of love, pride and habit.
Prisoner's Dilemma | Two people who each look after themselves can both end up worse off. | What happens if you both do what's best for you? | Two shops cut prices until neither makes money. | It's about strangers who meet once. You may know this person for years.
Hanlon's Razor | Don't blame malice for what a mistake explains. | What if they simply didn't know, or forgot? | You were left off the invitation by accident. | Some people count on you thinking so.
Win-Win Negotiation | Look behind what people ask for, to why they want it. | Why do they want what they want? | Two people fight over an orange. One needs the juice, the other the peel. | Now and then there really is only one orange and two thirsty people.
BATNA | Your power is your best option if you can't agree. | What will you do if the answer is no? | You ask for more with another offer in your pocket. | Think about walking away too much, and you will.
Social Proof | When we're unsure, we copy other people. | Would you still want this if nobody else did? | The full restaurant gets fuller. | The crowd is sometimes right, and copying it is quick.
Signalling | People pay to show things about themselves that they can't just say. | Who is this for? You, or people watching you? | A handwritten note says "I took the time". | See signals everywhere, and you'll miss people who mean it.
Reciprocity | People tend to give back what they're given. | What have you given before asking for this? | Help someone move house, and they'll help you. | Keep count, and it stops being a gift.
Tragedy of the Commons | What belongs to everyone gets used up by everyone. | Who looks after the part of this that nobody owns? | The office fridge. | Plenty of communities share things well, once they agree on rules.
Ladder of Inference | You go from what you saw to what you believe in a second, and forget the steps between. | What did you actually see or hear, before you decided what it meant? | They looked at their phone. So they're bored. So they don't respect me. | Check every rung every time, and you'll never finish a conversation.
`,
  values: `
Veil of Ignorance | Choose the rules before you know who you'll be. | Would you still call this fair if you might be anyone involved? | One child cuts the cake, and the other chooses the slice. | You always do know who you are, however hard you pretend.
Golden Mean | A virtue sits between too little and too much. | What would too much of this look like, and too little? | Courage lies between being reckless and being a coward. | The middle of two bad ideas can be a bad idea.
Categorical Imperative | Act only in a way you'd be happy for everyone to act. | What if everybody did what you're about to do? | One broken promise is handy. If everyone broke them, promises would mean nothing. | Strict rules can be cruel in unusual cases.
Greatest Good | Choose what does the most good for the most people. | Who gains, who loses, and by how much? | One street closed, and a whole town walks safely. | It can ask a few people to pay for everyone else.
Dichotomy of Control | Put your effort where you have a say, and make peace with the rest. | Which part of this is up to you? | You choose how you prepare. They choose who gets the job. | It can be an excuse for not fighting something you could change.
Front Page Test | Do it as if everyone will read about it tomorrow. | Would you be happy for people you respect to know exactly what you did, and why? | An expense claim you'd rather not explain. | Some right choices look terrible in a headline.
Ikigai | Look for where what you love, what you're good at, what's needed and what pays overlap. | What does this give you besides money? | A nurse who also teaches, and is tired but glad. | Few jobs do all four, and that's fine.
Eulogy Virtues | Some strengths go on a CV, and others get said at your funeral. | Which kind of person does this choice help you become? | "She always had time for you" is on nobody's CV. | You also have to eat before the funeral.
Precautionary Principle | If the harm could be severe, don't wait for proof before you take care. | What's the worst that could happen, and could you live with it? | Wear the helmet. | Doing nothing has dangers too, and they're easier to miss.
Ubuntu | A person is a person through other people. | Who are you in this together with, and have you asked them? | A village that raises a child, and a child who comes back. | Belonging can turn into pressure to agree.
`,
  invent: `
Lateral Thinking | Leave the obvious road on purpose, and come back from somewhere odd. | What's the most ridiculous answer, and what's useful about it? | A hotel with no front desk began as a silly idea. | Most odd ideas are only odd.
Analogy | See how a different field solved the same shape of problem. | Who has solved something like this in a completely different world? | A hospital learns to hand over patients by watching a racing pit crew. | Every analogy breaks somewhere. Find where before you lean on it.
Minimum Viable Test | Do the smallest thing that would teach you whether it works. | What's the cheapest way to find out by Friday? | Sell the cake to ten neighbours before renting the shop. | A bad small version can kill a good big idea.
Six Thinking Hats | Look at it one way at a time: facts, feelings, risks, hopes, ideas, and the plan. | Which of these have you skipped so far: facts, feelings, risks or hopes? | Ten minutes where even the critic must say what's good about it. | It can turn into a game where nobody says what they think.
SCAMPER | Swap, combine, adapt, change, reuse, remove or reverse a part. | What would you have if you took one part away? | Take the buttons off a phone. | It improves what's there, and seldom asks if it should be there.
Via Negativa | Getting better is often a matter of taking things away. | What could you stop doing instead? | Cancel two meetings before buying a time-management app. | Subtract for long enough and there's nothing left to improve.
Third Option | When you're stuck between two choices, look for one you haven't named. | What would you do if both of those were impossible? | Not "stay or leave", but "stay for six months, on new terms". | Sometimes there are only two, and looking for a third is hiding.
OODA Loop | Look, make sense of it, decide, act. Then do it again, faster. | What could you learn by moving now, instead of thinking longer? | A small team that ships every week outruns a careful big one. | Going round quickly in the wrong direction is still wrong.
Constraint as Fuel | A tight limit can force a better idea. | What would you do with a tenth of the time or money? | A film shot in one room, because that was all they could afford. | Some limits are just a lack of money, and no lesson is in them.
Hegelian Dialectic | Put an idea against its opposite, and look for something truer than both. | What does the opposite view get right that yours can't explain? | Freedom against safety gives you rules that everyone helped to write. | Not every fight has a wise middle. Some have a right side.
`,
};
