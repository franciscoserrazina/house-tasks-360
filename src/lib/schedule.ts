// Due dates and freshness for house tasks. Pure functions, no I/O.
// Dates are plain 'YYYY-MM-DD' strings in the house's time zone.

export const TIME_ZONE = 'Europe/Lisbon';

export type Mode = 'after' | 'weekly' | 'monthly';

export interface Schedulable {
	mode: Mode;
	every_days: number;
	weekdays: string | null; // '1,4' — 1 = Monday … 7 = Sunday
	month_day: number | null;
	last_done_at: string | null; // ISO timestamp
	snoozed_until: string | null; // 'YYYY-MM-DD'
	paused: number;
	/** 'YYYY-MM-DD' the current schedule took effect; weekday and monthly tasks aren't due before it */
	starts_on: string | null;
}

export interface Status {
	due: string; // 'YYYY-MM-DD'
	daysLeft: number; // < 0 late, 0 today
	/** 0 = just done, 1 = due now, > 1 late. Drives the room bars. */
	fill: number;
	neverDone: boolean;
	/** 'after' task never done yet: shown, but not nagged about */
	notStarted: boolean;
	isDue: boolean;
}

const DAY = 86_400_000;

export function localDate(d: Date = new Date(), timeZone = TIME_ZONE): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(d);
}

export function toDay(date: string): number {
	const [y, m, d] = date.split('-').map(Number);
	return Math.round(Date.UTC(y, m - 1, d) / DAY);
}

export function fromDay(day: number): string {
	return new Date(day * DAY).toISOString().slice(0, 10);
}

/** 1 = Monday … 7 = Sunday */
function weekday(day: number): number {
	const js = new Date(day * DAY).getUTCDay();
	return js === 0 ? 7 : js;
}

function daysInMonth(y: number, m: number): number {
	return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function parseWeekdays(s: string | null): number[] {
	return (s ?? '')
		.split(',')
		.map((x) => Number(x.trim()))
		.filter((n) => n >= 1 && n <= 7);
}

/** How many days one cycle lasts, for the fill bar. */
export function period(t: Schedulable): number {
	if (t.mode === 'weekly') {
		const n = parseWeekdays(t.weekdays).length;
		return n ? 7 / n : Math.max(1, t.every_days);
	}
	if (t.mode === 'monthly') return 30;
	return Math.max(1, t.every_days);
}

export function status(t: Schedulable, today: string): Status {
	const todayN = toDay(today);
	const lastN = t.last_done_at ? toDay(localDate(new Date(t.last_done_at))) : null;
	const startsN = t.starts_on ? toDay(t.starts_on) : null;
	// fixed schedules: first day that can be due
	const from = lastN === null ? (startsN ?? todayN) : Math.max(lastN + 1, startsN ?? 0);
	let dueN: number;

	if (t.mode === 'weekly' && parseWeekdays(t.weekdays).length) {
		const days = new Set(parseWeekdays(t.weekdays));
		dueN = from;
		while (!days.has(weekday(dueN))) dueN++;
	} else if (t.mode === 'monthly' && t.month_day) {
		const start = fromDay(from);
		let [y, m] = start.split('-').map(Number);
		const startD = Number(start.slice(8, 10));
		let d = Math.min(t.month_day, daysInMonth(y, m));
		if (d < startD) {
			m++;
			if (m > 12) {
				m = 1;
				y++;
			}
			d = Math.min(t.month_day, daysInMonth(y, m));
		}
		dueN = toDay(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
	} else {
		dueN = lastN === null ? todayN : lastN + Math.max(1, t.every_days);
	}

	if (t.snoozed_until && toDay(t.snoozed_until) > dueN) dueN = toDay(t.snoozed_until);

	const daysLeft = dueN - todayN;
	const p = period(t);
	// a "repeat after done" task that was never done has no clock yet: it starts on the first tick
	const notStarted = lastN === null && t.mode === 'after';
	const fill = notStarted ? 0 : Math.max(0, (p - daysLeft) / p);
	return { due: fromDay(dueN), daysLeft, fill, neverDone: lastN === null, notStarted, isDue: !notStarted && daysLeft <= 0 };
}

export function ago(iso: string | null, today: string): string {
	if (!iso) return 'never';
	const n = toDay(today) - toDay(localDate(new Date(iso)));
	if (n <= 0) return 'today';
	if (n === 1) return 'yesterday';
	return `${n} d ago`;
}

export function dueLabel(s: Status): string {
	if (s.notStarted) return 'not started';
	if (s.daysLeft < 0) return `${-s.daysLeft} d late`;
	if (s.daysLeft === 0) return 'today';
	if (s.daysLeft === 1) return 'tomorrow';
	return `in ${s.daysLeft} d`;
}

export function fillColor(fill: number): 'good' | 'warn' | 'late' {
	if (fill > 1) return 'late';
	if (fill >= 0.7) return 'warn';
	return 'good';
}

/** Who should do it next: a fixed person, the other one when taking turns, or null for either. */
export function nextPerson(
	t: { assignee_id: number | null; take_turns: number; last_done_by: number | null },
	peopleIds: number[]
): number | null {
	if (t.take_turns && peopleIds.length === 2) {
		if (t.last_done_by === null) return t.assignee_id ?? null;
		return peopleIds.find((id) => id !== t.last_done_by) ?? null;
	}
	return t.assignee_id;
}

export function repeatLabel(t: Schedulable): string {
	if (t.mode === 'weekly') {
		const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
		const days = parseWeekdays(t.weekdays);
		return days.length ? days.map((d) => names[d - 1]).join(', ') : 'weekly';
	}
	if (t.mode === 'monthly') return `day ${t.month_day ?? 1}`;
	return `every ${t.every_days} d`;
}
