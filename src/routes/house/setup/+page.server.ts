import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const [floors, rooms] = await Promise.all([
		locals.db.prepare('SELECT * FROM floors ORDER BY position, id').all<{ id: number; name: string }>(),
		locals.db
			.prepare('SELECT r.*, (SELECT COUNT(*) FROM tasks t WHERE t.room_id = r.id) AS tasks FROM rooms r ORDER BY position, id')
			.all<{ id: number; floor_id: number; name: string; tasks: number }>()
	]);
	return { floors: floors.results.map((f) => ({ ...f, rooms: rooms.results.filter((r) => r.floor_id === f.id) })) };
};

const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim().slice(0, 40);

export const actions: Actions = {
	addRoom: async ({ request, locals }) => {
		const f = await request.formData();
		const name = text(f, 'name');
		const floor = Number(f.get('floor_id'));
		if (!name || !floor) return fail(400);
		await locals.db
			.prepare('INSERT INTO rooms (floor_id, name, position) VALUES (?1, ?2, (SELECT COALESCE(MAX(position), 0) + 1 FROM rooms WHERE floor_id = ?1))')
			.bind(floor, name)
			.run();
	},
	renameRoom: async ({ request, locals }) => {
		const f = await request.formData();
		const name = text(f, 'name');
		if (!name) return fail(400);
		await locals.db.prepare('UPDATE rooms SET name = ? WHERE id = ?').bind(name, Number(f.get('id'))).run();
	},
	deleteRoom: async ({ request, locals }) => {
		const f = await request.formData();
		await locals.db.prepare('DELETE FROM rooms WHERE id = ?').bind(Number(f.get('id'))).run();
	},
	addFloor: async ({ request, locals }) => {
		const name = text(await request.formData(), 'name');
		if (!name) return fail(400);
		await locals.db
			.prepare('INSERT INTO floors (name, position) VALUES (?, (SELECT COALESCE(MAX(position), 0) + 1 FROM floors))')
			.bind(name)
			.run();
	},
	renameFloor: async ({ request, locals }) => {
		const f = await request.formData();
		const name = text(f, 'name');
		if (!name) return fail(400);
		await locals.db.prepare('UPDATE floors SET name = ? WHERE id = ?').bind(name, Number(f.get('id'))).run();
	},
	deleteFloor: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		const n = await locals.db.prepare('SELECT COUNT(*) AS n FROM rooms WHERE floor_id = ?').bind(id).first<{ n: number }>();
		if (n?.n) return fail(400, { error: 'Move or delete its rooms first' });
		await locals.db.prepare('DELETE FROM floors WHERE id = ?').bind(id).run();
	}
};
