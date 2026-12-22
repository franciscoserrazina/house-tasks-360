import { localDate } from '#lib/schedule';
import { ids, markDone, view } from '#lib/server/house';
import { addToList } from '#lib/server/pantry';
import type { TaskRow } from '#lib/server/types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const db = locals.db;
	const today = localDate();
	const [tasks, rooms, low] = await Promise.all([
		db.prepare('SELECT * FROM tasks WHERE paused = 0').all<TaskRow>(),
		db.prepare('SELECT id, name FROM rooms').all<{ id: number; name: string }>(),
		db
			.prepare(
				`SELECT i.id, i.name FROM pantry p JOIN items i ON i.id = p.item_id
				 WHERE ((i.kind = 'level' AND p.level != 'full') OR (i.kind = 'count' AND p.qty <= p.min_qty))
				   AND i.id NOT IN (SELECT item_id FROM list_entries)
				 ORDER BY i.name`
			)
			.all<{ id: number; name: string }>()
	]);
	const roomName = new Map(rooms.results.map((r) => [r.id, r.name]));
	const all = view(tasks.results, locals.people.map((p) => p.id), today);
	const due = all
		.filter((t) => t.status.isDue)
		.sort((a, b) => a.status.daysLeft - b.status.daysLeft || a.name.localeCompare(b.name))
		.map((t) => ({ ...t, room: t.room_id ? roomName.get(t.room_id) ?? null : null }));
	return { today, due, notStarted: all.filter((t) => t.status.notStarted).length, low: low.results };
};

export const actions: Actions = {
	done: async ({ request, locals }) => {
		await markDone(locals.db, ids(await request.formData()), locals.person!.id);
	},
	addLow: async ({ request, locals }) => {
		for (const id of ids(await request.formData())) {
			await addToList(locals.db, id, { source: 'low', by: locals.person!.id });
		}
	}
};
