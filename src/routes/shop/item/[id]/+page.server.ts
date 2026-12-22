import { error, fail, redirect } from '@sveltejs/kit';
import { addToList, checkLow } from '#lib/server/pantry';
import type { Item } from '#lib/server/types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const id = Number(params.id);
	const [item, pantry, aisles] = await Promise.all([
		locals.db.prepare('SELECT * FROM items WHERE id = ?').bind(id).first<Item>(),
		locals.db.prepare('SELECT * FROM pantry WHERE item_id = ?').bind(id).first<{ qty: number; min_qty: number }>(),
		locals.db.prepare('SELECT id, name FROM aisles ORDER BY position').all<{ id: number; name: string }>()
	]);
	if (!item) error(404, 'No such item');
	return { item, pantry, aisles: aisles.results };
};

export const actions: Actions = {
	save: async ({ request, locals, params }) => {
		const id = Number(params.id);
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim().slice(0, 60);
		if (!name) return fail(400, { error: 'Name?' });
		const kind = f.get('kind') === 'level' ? 'level' : 'count';
		const place = ['fridge', 'freezer', 'cupboard', 'other'].includes(String(f.get('place'))) ? String(f.get('place')) : 'cupboard';
		const unit = String(f.get('unit') ?? '').trim().slice(0, 12) || null;
		const aisle = Number(f.get('aisle_id')) || null;
		try {
			await locals.db
				.prepare('UPDATE items SET name = ?, kind = ?, place = ?, unit = ?, aisle_id = ? WHERE id = ?')
				.bind(name, kind, place, unit, aisle, id)
				.run();
		} catch {
			return fail(400, { error: 'That name is taken' });
		}
		const min = Math.max(0, Number(f.get('min_qty')) || 0);
		await locals.db.prepare('UPDATE pantry SET min_qty = ? WHERE item_id = ?').bind(min, id).run();
		await checkLow(locals.db, id);
		redirect(303, '/shop/pantry');
	},
	toList: async ({ locals, params }) => {
		await addToList(locals.db, Number(params.id), { by: locals.person!.id });
		redirect(303, '/shop');
	},
	removeFromPantry: async ({ locals, params }) => {
		await locals.db.prepare('DELETE FROM pantry WHERE item_id = ?').bind(Number(params.id)).run();
		redirect(303, '/shop/pantry');
	}
};
