import { localDate } from '#lib/schedule';
import { ids, markDone, view } from '#lib/server/house';
import type { TaskRow } from '#lib/server/types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const db = locals.db;
	const today = localDate();
	const [floors, rooms, tasks] = await Promise.all([
		db.prepare('SELECT * FROM floors ORDER BY position, id').all<{ id: number; name: string }>(),
		db.prepare('SELECT * FROM rooms ORDER BY position, id').all<{ id: number; floor_id: number; name: string }>(),
		db.prepare('SELECT * FROM tasks ORDER BY position, id').all<TaskRow>()
	]);
	const all = view(tasks.results, locals.people.map((p) => p.id), today);

	const roomViews = rooms.results.map((r) => {
		const ts = all.filter((t) => t.room_id === r.id && !t.paused);
		const last = ts.map((t) => t.last_done_at).filter(Boolean).sort().pop() ?? null;
		return {
			...r,
			fill: ts.length ? Math.max(...ts.map((t) => t.status.fill)) : 0,
			due: ts.filter((t) => t.status.isDue).length,
			started: ts.some((t) => !t.status.notStarted),
			last,
			count: ts.length
		};
	});

	const chores = all
		.filter((t) => t.room_id === null)
		.sort((a, b) => a.paused - b.paused || a.status.daysLeft - b.status.daysLeft);

	return {
		today,
		floors: floors.results.map((f) => ({ ...f, rooms: roomViews.filter((r) => r.floor_id === f.id) })),
		chores,
		choresDue: chores.filter((t) => !t.paused && t.status.isDue).length
	};
};

export const actions: Actions = {
	done: async ({ request, locals }) => {
		await markDone(locals.db, ids(await request.formData()), locals.person!.id);
	}
};
