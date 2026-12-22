import { describe, expect, it } from 'vitest';
import { nextPerson, status, type Schedulable } from './schedule';

const base: Schedulable = {
	mode: 'after',
	every_days: 7,
	weekdays: null,
	month_day: null,
	last_done_at: null,
	snoozed_until: null,
	paused: 0,
	starts_on: null
};

describe('status', () => {
	it('an "after" task never done is not started, not due', () => {
		const s = status(base, '2026-12-21');
		expect(s).toMatchObject({ neverDone: true, notStarted: true, isDue: false, fill: 0 });
	});

	it('a weekday task is due on its day even if never done', () => {
		// 2026-12-22 is a Tuesday
		const s = status({ ...base, mode: 'weekly', weekdays: '2' }, '2026-12-22');
		expect(s).toMatchObject({ isDue: true, notStarted: false, daysLeft: 0 });
	});

	it('counts from the last time it was done', () => {
		const s = status({ ...base, last_done_at: '2026-12-12T10:00:00Z' }, '2026-12-21');
		expect(s.due).toBe('2026-12-19');
		expect(s.daysLeft).toBe(-2);
		expect(s.fill).toBeGreaterThan(1);
	});

	it('uses Lisbon dates, not UTC', () => {
		// 23:30 UTC on 14 June is 00:30 on 15 June in Lisbon (summer time)
		const s = status({ ...base, every_days: 1, last_done_at: '2026-06-14T23:30:00Z' }, '2026-06-15');
		expect(s.due).toBe('2026-06-16');
	});

	it('weekly: next listed weekday after last done', () => {
		// 2026-12-21 is a Monday. Tue + Fri
		const t = { ...base, mode: 'weekly' as const, weekdays: '2,5' };
		expect(status({ ...t, last_done_at: '2026-12-18T10:00:00Z' }, '2026-12-21').due).toBe('2026-12-22');
		expect(status({ ...t, last_done_at: '2026-12-22T10:00:00Z' }, '2026-12-22').due).toBe('2026-12-25');
	});

	it('weekly: an old missed day shows as late', () => {
		const t = { ...base, mode: 'weekly' as const, weekdays: '5', last_done_at: '2026-12-11T10:00:00Z' };
		expect(status(t, '2026-12-21')).toMatchObject({ due: '2026-12-18', daysLeft: -3 });
	});

	it('a missed first day shows as late, even if never done', () => {
		const weekly = { ...base, mode: 'weekly' as const, weekdays: '2', starts_on: '2026-12-21' };
		expect(status(weekly, '2026-12-21')).toMatchObject({ due: '2026-12-22', isDue: false });
		expect(status(weekly, '2026-12-24')).toMatchObject({ due: '2026-12-22', daysLeft: -2, isDue: true });
		const monthly = { ...base, mode: 'monthly' as const, month_day: 5, starts_on: '2026-12-21' };
		expect(status(monthly, '2027-01-08')).toMatchObject({ due: '2027-01-05', daysLeft: -3, isDue: true });
	});

	it('days before the schedule started are not late', () => {
		const t = { ...base, mode: 'weekly' as const, weekdays: '2', last_done_at: '2026-12-01T10:00:00Z', starts_on: '2026-12-21' };
		expect(status(t, '2026-12-21').due).toBe('2026-12-22');
	});

	it('monthly: clamps to short months', () => {
		const t = { ...base, mode: 'monthly' as const, month_day: 31, last_done_at: '2027-01-31T10:00:00Z' };
		expect(status(t, '2027-02-01').due).toBe('2027-02-28');
	});

	it('monthly: rolls into next month', () => {
		const t = { ...base, mode: 'monthly' as const, month_day: 5, last_done_at: '2026-12-05T10:00:00Z' };
		expect(status(t, '2026-12-21').due).toBe('2027-01-05');
	});

	it('snooze pushes the due date', () => {
		const s = status({ ...base, snoozed_until: '2026-12-24' }, '2026-12-21');
		expect(s.due).toBe('2026-12-24');
	});
});

describe('nextPerson', () => {
	it('takes turns between two people', () => {
		expect(nextPerson({ assignee_id: null, take_turns: 1, last_done_by: 1 }, [1, 2])).toBe(2);
		expect(nextPerson({ assignee_id: null, take_turns: 1, last_done_by: 2 }, [1, 2])).toBe(1);
	});
	it('falls back to the fixed assignee', () => {
		expect(nextPerson({ assignee_id: 2, take_turns: 0, last_done_by: 1 }, [1, 2])).toBe(2);
		expect(nextPerson({ assignee_id: null, take_turns: 0, last_done_by: 1 }, [1, 2])).toBe(null);
	});
});
