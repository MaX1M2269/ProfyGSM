import { closedDates, hours } from "../content/site.ts";

type Day = { year: number; month: number; day: number; weekday: number };
export type Opening = { open: boolean; now: string; next: string };

const ZONE = "Europe/Bucharest";
const names = ["duminică", "luni", "marți", "miercuri", "joi", "vineri", "sâmbătă"];
/** From here on it says how many minutes are left. */
const SOON = 45;

const two = (value: number) => String(value).padStart(2, "0");
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** The calendar and the clock in Iași at this moment, summer time included, wherever the visitor is. */
function inIasi(moment: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(moment);
  const read = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  return { today: dayAt(read("year"), read("month"), read("day")), minutes: read("hour") * 60 + read("minute") };
}
function dayAt(year: number, month: number, day: number): Day {
  const date = new Date(Date.UTC(year, month - 1, day));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), weekday: date.getUTCDay() };
}

/** When the shop opens and closes on a day, or null if it does not. */
function scheduleOf({ year, month, day, weekday }: Day) {
  const date = `${two(month)}-${two(day)}`;
  if (closedDates.includes(date) || closedDates.includes(`${year}-${date}`)) return null;
  const plan = hours.find(({ days }) => (days as readonly number[]).includes(weekday));
  return plan?.open ? { open: plan.open, close: plan.close } : null;
}

/** The weekday in Iași, for the row that is marked in the schedule. */
export const todayInIasi = (moment = new Date()) => inIasi(moment).today.weekday;

/** Is somebody at the counter, and until or from when. */
export function openNow(moment = new Date()): Opening {
  const { today, minutes } = inIasi(moment);
  const plan = scheduleOf(today);
  if (plan && minutes >= minutesOf(plan.open) && minutes < minutesOf(plan.close)) {
    const left = minutesOf(plan.close) - minutes;
    return { open: true, now: "Deschis acum", next: left <= SOON ? `închidem în ${left} min` : `până la ${plan.close}` };
  }
  const closed = { open: false, now: "Închis acum" };
  if (plan && minutes < minutesOf(plan.open)) return { ...closed, next: `deschidem azi la ${plan.open}` };
  for (let ahead = 1; ahead < 15; ahead++) {
    const day = dayAt(today.year, today.month, today.day + ahead);
    const then = scheduleOf(day);
    if (!then) continue;
    const when = ahead === 1 ? "mâine" : ahead < 7 ? names[day.weekday] : `pe ${two(day.day)}.${two(day.month)}`;
    return { ...closed, next: `deschidem ${when} la ${then.open}` };
  }
  return { ...closed, next: "sună-ne pentru program" };
}
