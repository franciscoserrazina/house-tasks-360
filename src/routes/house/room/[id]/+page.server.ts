import { error } from '@sveltejs/kit';
import { localDate } from '#lib/schedule';
import { ids, markDone, view } from '#lib/server/house';
import type { TaskRow } from '#lib/server/types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const db = locals.db;
	const id = Number(params.id);
	const room = await db
		.prepare('SELECT r.*, f.name AS floor FROM rooms r JOIN floors f ON f.id = r.floor_id WHERE r.id = ?')
		.bind(id)
		.first<{ id: number; name: string; floor: string }>();
	if (!room) error(404, 'No such room');
	const [tasks, history] = await Promise.all([
		db.prepare('SELECT * FROM tasks WHERE room_id = ? ORDER BY position, id').bind(id).all<TaskRow>(),
		db
			.prepare(
				`SELECT l.done_at, l.person_id, t.name FROM task_log l JOIN tasks t ON t.id = l.task_id
				 WHERE t.room_id = ? ORDER BY l.done_at DESC LIMIT 40`
			)
			.bind(id)
			.all<{ done_at: string; person_id: number | null; name: string }>()
	]);
	const today = localDate();
	const list = view(tasks.results, locals.people.map((p) => p.id), today).sort(
		(a, b) =>
			a.paused - b.paused || Number(a.status.notStarted) - Number(b.status.notStarted) || a.status.daysLeft - b.status.daysLeft
	);

	// group the log by day and person: "18 Dec · Sink + mirror, Swap towels"
	const groups: { day: string; person_id: number | null; names: string[] }[] = [];
	for (const h of history.results) {
		const day = localDate(new Date(h.done_at));
		const g = groups.find((x) => x.day === day && x.person_id === h.person_id);
		if (g) g.names.push(h.name);
		else groups.push({ day, person_id: h.person_id, names: [h.name] });
	}

	return { room, tasks: list, history: groups.slice(0, 8), today };
};

export const actions: Actions = {
	done: async ({ request, locals }) => {
		await markDone(locals.db, ids(await request.formData()), locals.person!.id);
	}
};
