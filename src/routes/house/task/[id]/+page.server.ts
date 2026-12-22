import { error, fail, redirect } from '@sveltejs/kit';
import { fromDay, localDate, toDay } from '#lib/schedule';
import type { TaskRow } from '#lib/server/types';
import type { Actions, PageServerLoad } from './$types';

const blank = (room_id: number | null): Omit<TaskRow, 'id'> => ({
	room_id,
	name: '',
	mode: 'after',
	every_days: 7,
	weekdays: null,
	month_day: 1,
	assignee_id: null,
	take_turns: 0,
	remind: 'off',
	remind_days: 1,
	remind_time: '09:00',
	snoozed_until: null,
	paused: 0,
	starts_on: null,
	last_done_at: null,
	last_done_by: null,
	position: 0
});

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const db = locals.db;
	let task: (Omit<TaskRow, 'id'> & { id?: number }) | null;
	if (params.id === 'new') {
		const room = Number(url.searchParams.get('room')) || null;
		task = blank(room);
	} else {
		task = await db.prepare('SELECT * FROM tasks WHERE id = ?').bind(Number(params.id)).first<TaskRow>();
		if (!task) error(404, 'No such task');
	}
	const rooms = await db
		.prepare('SELECT r.id, r.name, f.name AS floor FROM rooms r JOIN floors f ON f.id = r.floor_id ORDER BY f.position, r.position, r.id')
		.all<{ id: number; name: string; floor: string }>();
	return { task, rooms: rooms.results };
};

function back(roomId: number | null) {
	return roomId ? `/house/room/${roomId}` : '/house?tab=chores';
}

const int = (v: FormDataEntryValue | null, min: number, max: number, fallback: number) => {
	const n = Math.round(Number(v));
	return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

export const actions: Actions = {
	save: async ({ request, locals, params }) => {
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim().slice(0, 80);
		if (!name) return fail(400, { error: 'Name?' });

		const roomRaw = Number(f.get('room_id'));
		const room_id = roomRaw > 0 ? roomRaw : null;
		const mode = ['after', 'weekly', 'monthly'].includes(String(f.get('mode'))) ? String(f.get('mode')) : 'after';
		const weekdays = f.getAll('wd').map(Number).filter((n) => n >= 1 && n <= 7).sort().join(',') || null;
		if (mode === 'weekly' && !weekdays) return fail(400, { error: 'Pick at least one day' });

		const who = String(f.get('who') ?? 'any');
		const people = new Set(locals.people.map((p) => p.id));
		const assignee_id = people.has(Number(who)) ? Number(who) : null;
		const take_turns = who === 'turns' ? 1 : 0;
		const remind = ['off', 'due', 'before'].includes(String(f.get('remind'))) ? String(f.get('remind')) : 'off';
		const time = String(f.get('remind_time') ?? '');

		const month_day = int(f.get('month_day'), 1, 31, 1);
		const paused = f.get('paused') ? 1 : 0;
		const values = [
			room_id,
			name,
			mode,
			int(f.get('every_days'), 1, 365, 7),
			weekdays,
			month_day,
			assignee_id,
			take_turns,
			remind,
			int(f.get('remind_days'), 1, 14, 1),
			/^\d{2}:\d{2}$/.test(time) ? time : '09:00',
			paused
		];
		const cols = 'room_id, name, mode, every_days, weekdays, month_day, assignee_id, take_turns, remind, remind_days, remind_time, paused';

		if (params.id === 'new') {
			await locals.db
				.prepare(
					`INSERT INTO tasks (${cols}, starts_on, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
					 (SELECT COALESCE(MAX(position), 0) + 1 FROM tasks WHERE room_id IS ?))`
				)
				.bind(...values, localDate(), room_id)
				.run();
		} else {
			const id = Number(params.id);
			const old = await locals.db.prepare('SELECT * FROM tasks WHERE id = ?').bind(id).first<TaskRow>();
			if (!old) error(404, 'No such task');
			// a new schedule, or coming back from a pause, starts today: no days missed before that
			const restart =
				old.mode !== mode ||
				(mode === 'weekly' && old.weekdays !== weekdays) ||
				(mode === 'monthly' && old.month_day !== month_day) ||
				(old.paused && !paused);
			const starts_on = restart ? localDate() : old.starts_on;
			const set = cols.split(', ').map((c) => `${c} = ?`).join(', ');
			await locals.db.prepare(`UPDATE tasks SET ${set}, starts_on = ? WHERE id = ?`).bind(...values, starts_on, id).run();
		}
		redirect(303, back(room_id));
	},

	snooze: async ({ request, locals, params }) => {
		const days = int((await request.formData()).get('days'), 1, 30, 1);
		const until = fromDay(toDay(localDate()) + days);
		const t = await locals.db
			.prepare('UPDATE tasks SET snoozed_until = ? WHERE id = ? RETURNING room_id')
			.bind(until, Number(params.id))
			.first<{ room_id: number | null }>();
		redirect(303, back(t?.room_id ?? null));
	},

	undo: async ({ locals, params }) => {
		// remove the latest log entry and roll "last done" back to the one before
		const id = Number(params.id);
		const db = locals.db;
		await db.batch([
			db.prepare('DELETE FROM task_log WHERE id = (SELECT id FROM task_log WHERE task_id = ? ORDER BY done_at DESC LIMIT 1)').bind(id),
			db
				.prepare(
					`UPDATE tasks SET
					   last_done_at = (SELECT done_at FROM task_log WHERE task_id = ?1 ORDER BY done_at DESC LIMIT 1),
					   last_done_by = (SELECT person_id FROM task_log WHERE task_id = ?1 ORDER BY done_at DESC LIMIT 1)
					 WHERE id = ?1`
				)
				.bind(id)
		]);
	},

	delete: async ({ locals, params }) => {
		const t = await locals.db
			.prepare('DELETE FROM tasks WHERE id = ? RETURNING room_id')
			.bind(Number(params.id))
			.first<{ room_id: number | null }>();
		redirect(303, back(t?.room_id ?? null));
	}
};
