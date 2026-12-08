import { useState, useEffect, useCallback, useMemo } from "react";
import type { CSSProperties } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import type {
  Athlete,
  HeadToHeadAthlete,
  HeadToHeadRace,
  HeadToHeadResult,
} from "../types/api-types";
import * as api from "../services/api-endpoints";
import { Card } from "../components/Card";
import { Background } from "../components/Background";
import { SearchDropdown } from "../components/SearchDropdown";
import { getContrastText } from "../utils/color";
import { DataNoticeFooter } from "../components/DataNotice";

const DEFAULT_COLOR_A = "#22d3ee";
const DEFAULT_COLOR_B = "#f5b731";

interface TeamLook {
  logoUrl: string | null;
  color: string | null;
  secondary: string | null;
}

function parseId(value: string | null): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatGap(seconds: number): string {
  const abs = Math.abs(seconds);
  if (abs < 60) return `${abs.toFixed(1)}s`;
  const m = Math.floor(abs / 60);
  const s = (abs - m * 60).toFixed(1).padStart(4, "0");
  return `${m}:${s}`;
}

function placeLabel(place: number): string {
  return place > 0 ? `#${place}` : "DNF";
}

function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      ></circle>
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      ></path>
    </svg>
  );
}

function AthleteBadge({
  athlete,
  look,
  color,
  align,
}: {
  athlete: HeadToHeadAthlete;
  look?: TeamLook;
  color: string;
  align: "left" | "right";
}) {
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col items-center gap-3 text-center ${
        align === "left"
          ? "md:items-start md:text-left"
          : "md:items-end md:text-right"
      }`}
    >
      {look?.logoUrl ? (
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-white p-2 md:h-16 md:w-16">
          <img
            src={look.logoUrl}
            alt=""
            className="h-full w-full object-contain"
          />
        </div>
      ) : (
        <div
          className="h-14 w-14 rounded-full border-2 md:h-16 md:w-16"
          style={{ borderColor: color }}
        />
      )}
      <div className="min-w-0">
        <Link
          to={`/${athlete.id}`}
          className="font-display text-xl leading-tight font-black tracking-tight break-words uppercase hover:underline md:text-2xl"
          style={{ color }}
        >
          {athlete.name}
        </Link>
        <p className="mt-1 text-sm text-ink/60">{athlete.teamName}</p>
      </div>
    </div>
  );
}

function Scoreboard({
  data,
  colorA,
  colorB,
  lookA,
  lookB,
  winsA,
  winsB,
  ties,
}: {
  data: HeadToHeadResult;
  colorA: string;
  colorB: string;
  lookA?: TeamLook;
  lookB?: TeamLook;
  winsA: number;
  winsB: number;
  ties: number;
}) {
  const total = winsA + winsB + ties;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);
  const leader =
    winsA > winsB
      ? data.athleteA.name
      : winsB > winsA
        ? data.athleteB.name
        : null;

  return (
    <div className="sb-panel overflow-hidden p-0">
      <div className="flex h-[3px] w-full">
        <div className="flex-1" style={{ backgroundColor: colorA }} />
        <div className="flex-1" style={{ backgroundColor: colorB }} />
      </div>
      <div className="p-6 md:p-8">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-center">
          <AthleteBadge
            athlete={data.athleteA}
            look={lookA}
            color={colorA}
            align="left"
          />
          <div className="flex shrink-0 flex-col items-center">
            <div className="flex items-baseline gap-4 font-display font-black tabular-nums">
              <span className="text-6xl md:text-7xl" style={{ color: colorA }}>
                {winsA}
              </span>
              <span className="text-3xl text-ink/30">–</span>
              <span className="text-6xl md:text-7xl" style={{ color: colorB }}>
                {winsB}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs tracking-wide text-ink/50 uppercase">
              {total} race{total === 1 ? "" : "s"}
              {ties > 0 ? ` · ${ties} tie${ties === 1 ? "" : "s"}` : ""}
            </p>
          </div>
          <AthleteBadge
            athlete={data.athleteB}
            look={lookB}
            color={colorB}
            align="right"
          />
        </div>

        {total > 0 && (
          <>
            <div className="mt-8 flex h-3 w-full overflow-hidden rounded-full bg-panel-2">
              <div
                style={{ width: `${pct(winsA)}%`, backgroundColor: colorA }}
              />
              <div className="bg-ink/20" style={{ width: `${pct(ties)}%` }} />
              <div
                style={{ width: `${pct(winsB)}%`, backgroundColor: colorB }}
              />
            </div>
            <p className="mt-4 text-center text-ink/70">
              {leader ? (
                <>
                  <span className="font-semibold text-ink">{leader}</span> leads
                  the head to head {Math.max(winsA, winsB)}–
                  {Math.min(winsA, winsB)}.
                </>
              ) : (
                "Dead even."
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function RaceRow({
  race,
  colorA,
  colorB,
  idx,
}: {
  race: HeadToHeadRace;
  colorA: string;
  colorB: string;
  idx: number;
}) {
  const winnerColor =
    race.winner === "A" ? colorA : race.winner === "B" ? colorB : undefined;
  const cell = (time: string, place: number, won: boolean, color: string) => (
    <td className="px-3 py-2 whitespace-nowrap">
      <span
        className={`font-mono ${won ? "font-bold" : "text-ink/60"}`}
        style={won ? { color } : undefined}
      >
        {time || "—"}
      </span>
      <span className="ml-2 text-xs text-ink/50">{placeLabel(place)}</span>
    </td>
  );

  return (
    <tr
      className={`border-b border-border/50 ${idx % 2 === 1 ? "bg-panel-2/40" : ""}`}
      style={
        winnerColor ? { boxShadow: `inset 3px 0 0 ${winnerColor}` } : undefined
      }
    >
      <td className="px-3 py-2 whitespace-nowrap text-ink/60">
        {formatDate(race.meetDate)}
      </td>
      <td className="px-3 py-2 text-ink/80">{race.meetName}</td>
      <td className="px-3 py-2 whitespace-nowrap text-ink/60">{race.event}</td>
      {cell(race.timeA, race.placeA, race.winner === "A", colorA)}
      {cell(race.timeB, race.placeB, race.winner === "B", colorB)}
      <td className="px-3 py-2 font-mono text-sm whitespace-nowrap text-ink/70">
        {race.gapSeconds === null || race.gapSeconds === 0
          ? "—"
          : formatGap(race.gapSeconds)}
      </td>
    </tr>
  );
}

export const HeadToHead: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const idA = parseId(searchParams.get("a"));
  const idB = parseId(searchParams.get("b"));

  // Which pair is being compared; the fetched response and the distance
  // filter are both tied to it, so changing runners resets them.
  const pairKey = idA && idB ? `${idA}-${idB}` : null;
  const [response, setResponse] = useState<{
    key: string;
    data: HeadToHeadResult | null;
    message: string;
  } | null>(null);
  const [filter, setFilter] = useState<{ key: string | null; event: string }>({
    key: null,
    event: "all",
  });
  const eventFilter = filter.key === pairKey ? filter.event : "all";
  const setEventFilter = (event: string) => setFilter({ key: pairKey, event });

  const samePerson = idA !== null && idA === idB;
  const current = response && response.key === pairKey ? response : null;
  const loading = pairKey !== null && !samePerson && current === null;
  const data = current?.data ?? null;
  const message = samePerson
    ? "Pick two different athletes."
    : (current?.message ?? "");
  // Team logos and colors keyed by team id. These came from TFRRS via
  // api.getTeamExtras, which can't be called under its current terms of
  // service, so this stays empty and the default colors are used.
  const [looks] = useState<Record<number, TeamLook>>({});
  // Names picked in the search boxes, so they show before the comparison loads.
  const location = useLocation();
  const [pickedNames, setPickedNames] = useState<Record<number, string>>(
    () =>
      (location.state as { names?: Record<number, string> } | null)?.names ??
      {},
  );

  const fetchAthletes = useCallback(
    (query: string): Promise<Athlete[]> => api.searchAthletes(query),
    [],
  );

  const setSide = (side: "a" | "b", athlete: Athlete) => {
    setPickedNames((prev) => ({ ...prev, [athlete.id]: athlete.name }));
    const next = new URLSearchParams(searchParams);
    next.set(side, String(athlete.id));
    setSearchParams(next, { replace: true });
  };

  const swap = () => {
    if (!idA && !idB) return;
    const next = new URLSearchParams();
    if (idB) next.set("a", String(idB));
    if (idA) next.set("b", String(idA));
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (!idA || !idB || idA === idB) return;
    const key = `${idA}-${idB}`;
    let cancelled = false;
    api
      .getHeadToHead(idA, idB)
      .then((res) => {
        if (cancelled) return;
        setResponse(
          res.success && res.data
            ? { key, data: res.data, message: "" }
            : {
                key,
                data: null,
                message: res.message || "Failed to load head to head",
              },
        );
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Head to head error:", error);
        setResponse({ key, data: null, message: "API not reachable" });
      });
    return () => {
      cancelled = true;
    };
  }, [idA, idB]);

  const lookA =
    data?.athleteA.teamId != null ? looks[data.athleteA.teamId] : undefined;
  const lookB =
    data?.athleteB.teamId != null ? looks[data.athleteB.teamId] : undefined;
  const colorA = lookA?.color || DEFAULT_COLOR_A;
  // Teammates (or teams with the same primary) get B's secondary color, or gold.
  const colorB = (() => {
    const primary = lookB?.color || DEFAULT_COLOR_B;
    if (primary.toLowerCase() !== colorA.toLowerCase()) return primary;
    const secondary = lookB?.secondary;
    return secondary && secondary.toLowerCase() !== colorA.toLowerCase()
      ? secondary
      : DEFAULT_COLOR_B;
  })();

  const events = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    data.races.forEach((r) =>
      counts.set(r.event, (counts.get(r.event) ?? 0) + 1),
    );
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [data]);

  const visibleRaces = useMemo(() => {
    if (!data) return [];
    return eventFilter === "all"
      ? data.races
      : data.races.filter((r) => r.event === eventFilter);
  }, [data, eventFilter]);

  const tally = useMemo(
    () => ({
      winsA: visibleRaces.filter((r) => r.winner === "A").length,
      winsB: visibleRaces.filter((r) => r.winner === "B").length,
      ties: visibleRaces.filter((r) => r.winner === "tie").length,
    }),
    [visibleRaces],
  );

  const nameFor = (id: number | null, side: HeadToHeadAthlete | undefined) =>
    id === null ? "" : side?.id === id ? side.name : (pickedNames[id] ?? "");

  const chipStyle = (active: boolean): CSSProperties =>
    ({
      "--btn-accent": colorA,
      ...(active
        ? {
            backgroundColor: colorA,
            borderColor: colorA,
            color: getContrastText(colorA),
          }
        : {}),
    }) as CSSProperties;

  return (
    <div className="min-h-screen w-full">
      <Background primaryColor={colorA} secondaryColor={colorB} />
      <div className="fixed top-4 right-4 z-50">
        <Link to="/" className="sb-btn px-4 py-2 text-sm">
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to Search
        </Link>
      </div>

      <div className="mx-auto w-full max-w-4xl px-4 py-20 md:py-24">
        <header className="mb-12 text-center">
          <h1 className="font-display text-4xl leading-none font-black tracking-tight text-ink uppercase md:text-6xl">
            Head to Head
          </h1>
          <p className="mt-5 text-lg text-ink/60">
            Every race two runners have both finished, and who came out ahead.
          </p>
        </header>

        <div className="w-full space-y-8">
          <Card
            title="Pick Two Runners"
            description="Search by name. The faster time in each shared race gets the win."
            accentHex={colorA}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-end">
              <div className="flex-1">
                <SearchDropdown<Athlete>
                  label="Runner 1"
                  onSelect={(a) => setSide("a", a)}
                  fetchResults={fetchAthletes}
                  renderItem={(a) => (
                    <>
                      {a.name} ({a.gender === "Men" ? "M" : "F"}) ({a.teamName})
                    </>
                  )}
                  getItemKey={(a) => a.id}
                  getDisplayValue={(a) => a.name}
                  initialValue={nameFor(idA, data?.athleteA)}
                  placeholder="Search for an athlete..."
                />
              </div>
              <button
                onClick={swap}
                className="sb-btn self-center px-3 py-2 text-sm md:self-end"
                title="Swap runners"
                aria-label="Swap runners"
              >
                ⇄
              </button>
              <div className="flex-1">
                <SearchDropdown<Athlete>
                  label="Runner 2"
                  onSelect={(a) => setSide("b", a)}
                  fetchResults={fetchAthletes}
                  renderItem={(a) => (
                    <>
                      {a.name} ({a.gender === "Men" ? "M" : "F"}) ({a.teamName})
                    </>
                  )}
                  getItemKey={(a) => a.id}
                  getDisplayValue={(a) => a.name}
                  initialValue={nameFor(idB, data?.athleteB)}
                  placeholder="Search for an athlete..."
                />
              </div>
            </div>
          </Card>

          {loading && (
            <div className="sb-panel flex flex-col items-center px-8 py-14 text-center">
              <Spinner className="mb-4 h-12 w-12 text-signal" />
              <p className="text-lg text-ink/70">Lining them up...</p>
            </div>
          )}

          {!loading && message && (
            <div className="sb-panel px-6 py-6 text-center">
              <p className="text-lg font-semibold text-crimson">{message}</p>
            </div>
          )}

          {!loading && data && (
            <>
              <Scoreboard
                data={data}
                colorA={colorA}
                colorB={colorB}
                lookA={lookA}
                lookB={lookB}
                {...tally}
              />

              {data.races.length === 0 ? (
                <div className="sb-panel px-8 py-8 text-center">
                  <p className="text-lg text-ink/70">
                    These two haven't raced each other in any meet on file.
                  </p>
                </div>
              ) : (
                <Card
                  title="Races"
                  description={`${visibleRaces.length} shared race${
                    visibleRaces.length === 1 ? "" : "s"
                  }, newest first. Gap is how far behind the loser finished.`}
                  accentHex={colorB}
                >
                  {events.length > 1 && (
                    <div className="mb-5 flex flex-wrap gap-2">
                      <button
                        onClick={() => setEventFilter("all")}
                        className="sb-btn px-3 py-1.5 text-xs"
                        style={chipStyle(eventFilter === "all")}
                      >
                        All ({data.races.length})
                      </button>
                      {events.map(([event, count]) => (
                        <button
                          key={event}
                          onClick={() => setEventFilter(event)}
                          className="sb-btn px-3 py-1.5 text-xs"
                          style={chipStyle(eventFilter === event)}
                        >
                          {event} ({count})
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-border">
                          {[
                            "Date",
                            "Meet",
                            "Event",
                            data.athleteA.name,
                            data.athleteB.name,
                            "Gap",
                          ].map((h, i) => (
                            <th
                              key={i}
                              className="px-3 py-2 font-display text-xs font-bold tracking-wide whitespace-nowrap text-ink/60 uppercase"
                              style={
                                i === 3
                                  ? { color: colorA }
                                  : i === 4
                                    ? { color: colorB }
                                    : undefined
                              }
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRaces.map((race, idx) => (
                          <RaceRow
                            key={`${race.meetId}-${race.event}`}
                            race={race}
                            colorA={colorA}
                            colorB={colorB}
                            idx={idx}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          )}
        </div>

        <footer className="mt-16 text-center">
          <DataNoticeFooter />
          <p className="font-mono text-sm text-ink/40">
            © 2026 Anton Michna. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
};
