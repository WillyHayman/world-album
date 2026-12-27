export type Day = { day: string; counts: Record<string, number> };

const sum = (days: Day[], metric: string) => days.reduce((total, d) => total + (d.counts[metric] ?? 0), 0);
const plusDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);

/** Totals for the seven finished days before today, and the seven before those. */
export function compareWeeks(days: Day[], today: string) {
  const between = (from: number, to: number) =>
    days.filter((d) => d.day >= plusDays(today, from) && d.day <= plusDays(today, to));
  const [now, before] = [between(-7, -1), between(-14, -8)];
  const at = (n: number) => days.find((d) => d.day === plusDays(today, n))?.counts ?? {};
  return (metric: string) =>
    metric === "collectors" // Counted over a week already, so the last day has the answer.
      ? { now: at(-1).collectors ?? 0, before: at(-8).collectors ?? 0 }
      : { now: sum(now, metric), before: sum(before, metric) };
}

/** Of the people who joined in four weeks, how many were back exactly `after` days later. */
export function returnRate(days: Day[], today: string, after: 1 | 7 | 30) {
  const byDay = new Map(days.map((d) => [d.day, d.counts]));
  let [joined, back] = [0, 0];
  for (let ago = after + 1; ago <= after + 28; ago++) {
    const start = plusDays(today, -ago);
    joined += byDay.get(start)?.joined ?? 0;
    back += byDay.get(plusDays(start, after))?.[`returned_${after}`] ?? 0;
  }
  return { joined, back };
}
