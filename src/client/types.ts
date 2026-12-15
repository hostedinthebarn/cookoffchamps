import type { HeardFrom } from "../shared/heardFrom";
import type { Placing } from "../shared/ranking";
import type { GrandChampion, ScorePlacing } from "../shared/scoring";

export type Status = "setup" | "open" | "closed" | "revealed";
export type Kind = "family" | "pro";

export interface EventSummary {
  id: string;
  code: string;
  name: string;
  date: string | null;
  status: Status;
  /** Missing only on views that never show it (the guest's page, so far). */
  kind?: Kind;
}

export interface ManageEntry {
  id: string;
  categoryId: string;
  number: number;
  cookName: string;
  dishName: string;
  photoKey: string | null;
  /** The raffle-ticket number (pro events, SW-25); null until turned in. */
  ticket: string | null;
}

export interface Judge {
  id: string;
  name: string;
}

export interface Criterion {
  id: string;
  name: string;
  weight: number;
  position: number;
}

/** A pro event's scoring setup and progress (SW-25). */
export interface Judging {
  criteria: Criterion[];
  dropOutliers: boolean;
  showDishNames: boolean;
  peoplesChoice: boolean;
  grandChampion: boolean;
  cookComments: boolean;
  /** The submitted cards: which judge has scored which dish. */
  scored: { judgeId: string; entryId: string }[];
}

export interface ManageView {
  event: EventSummary;
  role: "creator" | "co";
  proPreview: boolean;
  categories: { id: string; name: string; position: number }[];
  entries: ManageEntry[];
  organizers: { email: string; role: "creator" | "co" }[];
  votesCast: { categoryId: string; votes: number }[];
  /** Paper counts per dish (SW-92), and how many ballots were handed out, if entered. */
  paperVotes: { entryId: string; count: number }[];
  paperBallots: number | null;
  /** How the creator heard about us (MKT-149); null until answered. */
  heardFrom: HeardFrom | null;
  judges: Judge[];
  judging: Judging;
}

export interface JudgeDish {
  entryId: string;
  ticket: string;
  category: string | null;
  dishName?: string;
}

export interface JudgeCard {
  entryId: string;
  scores: Record<string, number>;
  comment: string | null;
  locked: boolean;
}

export interface JudgePage {
  judge: { name: string };
  event: { id: string; name: string; date: string | null; status: Status };
  criteria: { id: string; name: string; weight: number }[];
  dishes: JudgeDish[];
  cards: JudgeCard[];
}

export interface JudgedScore {
  entryId: string;
  categoryId: string;
  score: number | null;
  judges: number;
  counted: number;
  byCriterion: Record<string, number>;
}

export interface JudgeComment {
  entryId: string;
  judgeId: string;
  judge: string;
  comment: string;
}

export interface Totals {
  /** `votes` is phone plus paper (SW-92). */
  totals: { entryId: string; categoryId: string; votes: number; phone: number; paper: number }[];
  /** Pro events only (SW-25): the judged standings, the awards and the comments. */
  judged?: {
    scores: JudgedScore[];
    placings: Record<string, ScorePlacing[]>;
    criteria: { id: string; name: string; weight: number }[];
    peoplesChoice: Record<string, Placing> | null;
    grandChampion: GrandChampion[] | null;
    comments: JudgeComment[];
  };
}

export interface PublicEntry {
  id: string;
  number: number;
  dishName: string;
  photoKey: string | null;
  cookName?: string;
  votes?: number;
  /** Family results (SW-92): the split of `votes`. */
  phoneVotes?: number;
  paperVotes?: number;
  /** Pro events (SW-25): the raffle ticket, and once revealed the judged result. */
  ticket?: string;
  score?: number | null;
  byCriterion?: Record<string, number>;
}

export interface PublicCategory {
  id: string;
  name: string;
  entries: PublicEntry[];
  /** Family events, once revealed. */
  placings?: Placing[];
  /** Pro events, once revealed. */
  scorePlacings?: ScorePlacing[];
  peoplesChoice?: Placing | null;
}

export interface PublicView {
  event: EventSummary & { peoplesChoice?: boolean; cookComments?: boolean };
  turnstileSiteKey: string;
  myVotes: Record<string, string>;
  categories: PublicCategory[];
  /** Pro events, once revealed. */
  criteria?: { id: string; name: string; weight: number }[];
  grandChampion?: GrandChampion[] | null;
}
