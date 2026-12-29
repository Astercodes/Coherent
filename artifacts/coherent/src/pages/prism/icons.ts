import {
  Accessibility, Activity, AlarmClock, Anchor, Atom, BadgeCheck, Ban, BatteryLow, Bird, Blocks, Brain, BrickWall, Brush, Calculator, CalendarClock, ChartNoAxesCombined,
  ChartScatter, CircleDot, CircleHelp, ClipboardList, Clock, CloudLightning, Coins, Combine, Crosshair, Dices, DoorOpen, Drama, Eye, EyeOff, Feather, Fence,
  Flame, FlaskConical, Footprints, Fuel, Gavel, Gem, GitBranch, GitFork, Globe, Grid2x2, HandCoins, HandHeart, Handshake, HardHat, HatGlasses, Hammer, HeartHandshake, Hourglass, Infinity as Forever,
  Landmark, Layers, Lightbulb, Link, Magnet, Map as MapIcon, Megaphone, Merge, MessageCircleQuestion, MountainSnow, Mountain, Network, Newspaper, Orbit, PackageMinus, PartyPopper, Puzzle, Quote,
  Radio, RefreshCw, Repeat, Rocket, RotateCcw, Ruler, Scale, ScanSearch, Scissors, Search, Shield, ShieldAlert, Shuffle, Signpost, Skull, Sparkles, Split, Sprout, Star, Target,
  ThermometerSun, Ticket, TrafficCone, TrendingDown, TriangleAlert, Users, UsersRound, Vote, Weight, Wind, Wine, Wrench, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "first-principles": Blocks, inversion: RotateCcw, "five-whys": CircleHelp, "occams-razor": Scissors, "map-and-territory": MapIcon, steelman: Shield, "issue-tree": GitFork, reframing: ScanSearch, "circle-of-competence": CircleDot, falsification: FlaskConical,
  "second-order-thinking": Footprints, premortem: Skull, "10-10-10": Clock, "regret-minimisation": Hourglass, "one-way-and-two-way-doors": DoorOpen, "opportunity-cost": Signpost, compounding: ChartNoAxesCombined, backcasting: CalendarClock, "scenario-planning": GitBranch, "chestertons-fence": Fence,
  "base-rates": Users, "bayesian-updating": RefreshCw, "expected-value": Dices, "margin-of-safety": HardHat, "black-swan": Bird, "regression-to-the-mean": TrendingDown, "asymmetric-bets": Rocket, "kelly-criterion": Coins, "survivorship-bias": EyeOff, "fermi-estimate": Calculator,
  "humes-razor": Scale, "correlation-and-causation": Link, "control-group": Grid2x2, "source-check": BadgeCheck, triangulation: TriangleAlert, "goodharts-law": Target, "signal-and-noise": Radio, "absence-of-evidence": Search, "thought-experiment": Brain, "socratic-questioning": MessageCircleQuestion,
  "confirmation-bias": Eye, "sunk-cost": Ticket, "loss-aversion": BatteryLow, availability: CloudLightning, anchoring: Anchor, "dunning-kruger-effect": Mountain, "status-quo-bias": BrickWall, "planning-fallacy": TrafficCone, "fundamental-attribution-error": Drama, "hot-and-cold-states": ThermometerSun,
  "pareto-principle": ChartScatter, "marginal-thinking": Ruler, "diminishing-returns": Wine, satisficing: Gavel, "eisenhower-matrix": AlarmClock, "comparative-advantage": Hammer, "skin-in-the-game": Flame, "theory-of-constraints": Crosshair, "weighted-decision-matrix": ClipboardList, "hell-yes-or-no": Vote,
  "feedback-loops": Repeat, "leverage-points": Wrench, bottlenecks: Weight, emergence: Sparkles, "critical-mass": Atom, "unintended-consequences": Shuffle, entropy: Wind, antifragility: Activity, "network-effects": Network, "iceberg-model": MountainSnow,
  incentives: HandCoins, "prisoners-dilemma": Split, "hanlons-razor": Feather, "win-win-negotiation": Handshake, batna: ShieldAlert, "social-proof": UsersRound, signalling: Megaphone, reciprocity: HeartHandshake, "tragedy-of-the-commons": Globe, "ladder-of-inference": Layers,
  "veil-of-ignorance": HatGlasses, "golden-mean": Magnet, "categorical-imperative": Landmark, "greatest-good": PartyPopper, "dichotomy-of-control": Accessibility, "front-page-test": Newspaper, ikigai: Orbit, "eulogy-virtues": Quote, "precautionary-principle": Ban, ubuntu: HandHeart,
  "lateral-thinking": Lightbulb, analogy: Puzzle, "minimum-viable-test": Sprout, "six-thinking-hats": Brush, scamper: Combine, "via-negativa": PackageMinus, "third-option": Star, "ooda-loop": Forever, "constraint-as-fuel": Fuel, "hegelian-dialectic": Merge,
};

export const iconOf = (id: string): LucideIcon => ICONS[id] ?? Gem;
