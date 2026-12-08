export interface AthleteResult {
  athleteName: string;
  sport: string;
  gender: string;
  teamId: number;
  teamName: string;
  meetName: string;
  event: string;
  time: string;
  place: number;
}

export interface TopKAverageResult {
  meetName: string;
  averageTime: string; // MM:SS.ms format
  athleteResults: SingleMeetAthleteResult[];
}

export interface SingleMeetAthleteResult {
  athleteName: string;
  athleteId: number;
  time: string;
  place: number;
}

export interface HeadToHeadAthlete {
  id: number;
  name: string;
  teamId: number | null;
  teamName: string;
  gender: string;
}

export type HeadToHeadWinner = 'A' | 'B' | 'tie';

export interface HeadToHeadRace {
  meetId: number;
  meetName: string;
  meetDate: string; // YYYY-MM-DD
  event: string;
  timeA: string;
  placeA: number;
  timeB: string;
  placeB: number;
  // Seconds B finished behind A (positive = A faster). Null if either time is missing.
  gapSeconds: number | null;
  winner: HeadToHeadWinner;
}

export interface HeadToHeadResult {
  athleteA: HeadToHeadAthlete;
  athleteB: HeadToHeadAthlete;
  winsA: number;
  winsB: number;
  ties: number;
  races: HeadToHeadRace[];
}
