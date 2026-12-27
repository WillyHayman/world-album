import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getNumbers } from "@/features/editorial/queries";
import { compareWeeks, returnRate } from "@/features/editorial/week-numbers";

export const metadata: Metadata = { title: "Numbers" };

const FIRST_DAY = [
  ["visits", "Visits"],
  ["joined", "Opened their first pack or signed up"],
  ["joined_explored", "Read a card they own"],
  ["joined_answered", "Answered a question right"],
  ["joined_saved", "Kept their collection with an email address"],
] as const;
const PLAY = [
  ["packs", "Packs opened"],
  ["explored", "Cards read"],
  ["right_answers", "Right answers"],
  ["wrong_answers", "Wrong answers"],
  ["swaps", "Swaps"],
  ["views", "Pages opened"],
  ["reports", "Mistakes reported"],
] as const;
const DAILY = [
  ["visits", "Visits"],
  ["joined", "New players"],
  ["active", "Players"],
  ["packs", "Packs"],
  ["explored", "Read"],
  ["right_answers", "Right"],
] as const;

const dayName = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const count = new Intl.NumberFormat("en-GB");
const percent = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : "");

export default async function NumbersPage() {
  const { days, cards } = await getNumbers();
  const today = days.reduce((latest, d) => (d.day > latest ? d.day : latest), "");
  const week = compareWeeks(days, today);
  const collectors = week("collectors");
  const answers = cards.map((c) => ({ ...c, tries: c.mastered + c.wrong }));

  const weeks = (rows: readonly (readonly [string, string])[]) => (
    <Table head={["", "Last 7 days", "7 days before"]}>
      {rows.map(([metric, label]) => (
        <Row key={metric} name={label} cells={[week(metric).now, week(metric).before]} />
      ))}
    </Table>
  );
  return (
    <>
      <h1 className="text-[40px]">Numbers</h1>
      <p className="mt-2 max-w-[70ch]">
        Counted in our own database, without names. Weeks are the seven finished days before today, in UTC.
        Staff are left out, except from visits and pages.
      </p>

      <section className="bg-panel rounded-card mt-8 p-5">
        <h2 className="text-2xl">Weekly Meaningful Collectors</h2>
        <p className="font-title mt-1 text-[52px] leading-tight font-extrabold">
          {count.format(collectors.now)}
        </p>
        <p>The week before: {count.format(collectors.before)}</p>
        <p className="text-soft mt-2 max-w-[70ch] text-sm">
          People who got a card, read one or answered a question, and also swapped, started another album or
          looked at a card they did not have. If packs go up and this does not, people are only opening packs.
        </p>
      </section>

      <h2 className="mt-10 mb-3 text-[28px]">First day</h2>
      {weeks(FIRST_DAY)}

      <h2 className="mt-10 mb-3 text-[28px]">Coming back</h2>
      <Table head={["", "Joined", "Came back", "Share"]}>
        {([1, 7, 30] as const).map((after) => {
          const { joined, back } = returnRate(days, today, after);
          return (
            <Row
              key={after}
              name={after === 1 ? "The next day" : `After ${after} days`}
              cells={[joined, back, percent(back, joined)]}
            />
          );
        })}
      </Table>
      <p className="text-soft mt-2 max-w-[70ch] text-sm">
        Four weeks of new players, counted if they came back on exactly that day. With fewer than a hundred
        players, a few percent means nothing.
      </p>

      <h2 className="mt-10 mb-3 text-[28px]">Playing</h2>
      {weeks(PLAY)}

      <h2 className="mt-10 mb-3 text-[28px]">Day by day</h2>
      <Table head={["", ...DAILY.map(([, label]) => label)]}>
        {[...days]
          .sort((a, b) => b.day.localeCompare(a.day))
          .slice(0, 14)
          .map(({ day, counts }) => (
            <Row
              key={day}
              name={day === today ? "Today so far" : dayName.format(new Date(day))}
              cells={DAILY.map(([metric]) => counts[metric] ?? 0)}
            />
          ))}
      </Table>

      <h2 className="mt-10 mb-3 text-[28px]">Cards</h2>
      <Table head={["", "Opened, 30 days", "Read by owners", "Mastered", "Wrong answers", "Open reports"]}>
        {answers.map((card) => (
          <Row
            key={card.slug}
            name={
              <Link href={`/admin/cards/${card.slug}`} className="text-link underline">
                {card.name}
              </Link>
            }
            cells={[
              card.views,
              card.explored,
              card.mastered,
              `${count.format(card.wrong)}${card.tries ? ` (${percent(card.wrong, card.tries)})` : ""}`,
              card.open_reports,
            ]}
          />
        ))}
      </Table>
    </>
  );
}

/** Scrolls sideways by itself on a phone, by keyboard as well. */
function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div tabIndex={0} role="group" aria-label="Table" className="overflow-x-auto">
      <table className="border-line w-full border-b">
        <thead>
          <tr>
            {head.map((name, i) =>
              i ? (
                <th key={name} scope="col" className="py-2 ps-4 text-end text-sm font-semibold">
                  {name}
                </th>
              ) : (
                <td key={name} />
              ),
            )}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Row({ name, cells }: { name: ReactNode; cells: (number | string)[] }) {
  return (
    <tr className="border-line border-t">
      <th scope="row" className="min-w-36 py-2 text-start font-normal">
        {name}
      </th>
      {cells.map((cell, i) => (
        <td key={i} className="py-2 ps-4 text-end font-semibold whitespace-nowrap tabular-nums">
          {typeof cell === "number" ? count.format(cell) : cell || "–"}
        </td>
      ))}
    </tr>
  );
}
