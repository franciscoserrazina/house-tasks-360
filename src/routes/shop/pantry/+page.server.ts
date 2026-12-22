import { fail } from '@sveltejs/kit';
import { checkLow, itemByName } from '#lib/server/pantry';
import type { Actions, PageServerLoad } from './$types';

const PLACES = ['fridge', 'freezer', 'cupboard', 'other'] as const;

interface Row {
	id: number;
	name: string;
	kind: 'count' | 'level';
	unit: string | null;
	place: (typeof PLACES)[number];
	qty: number;
	level: 'full' | 'low' | 'out';
	min_qty: number;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const filter = PLACES.find((p) => p === url.searchParams.get('place')) ?? null;
	const rows = await locals.db
		.prepare(
			`SELECT i.id, i.name, i.kind, i.unit, i.place, p.qty, p.level, p.min_qty
			 FROM pantry p JOIN items i ON i.id = p.item_id ORDER BY i.name`
		)
		.all<Row>();
	const groups = PLACES.filter((p) => !filter || p === filter)
		.map((p) => ({ place: p, items: rows.results.filter((r) => r.place === p) }))
		.filter((g) => g.items.length);
	return { groups, filter, places: PLACES, empty: rows.results.length === 0 };
};

export const actions: Actions = {
	step: async ({ request, locals }) => {
		const f = await request.formData();
		const id = Number(f.get('id'));
		const delta = Number(f.get('delta')) > 0 ? 1 : -1;
		await locals.db
			.prepare('UPDATE pantry SET qty = MAX(0, qty + ?), updated_at = ? WHERE item_id = ?')
			.bind(delta, new Date().toISOString(), id)
			.run();
		if (delta < 0) await checkLow(locals.db, id);
	},
	level: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		await locals.db
			.prepare(
				`UPDATE pantry SET level = CASE level WHEN 'full' THEN 'low' WHEN 'low' THEN 'out' ELSE 'full' END,
				 updated_at = ? WHERE item_id = ?`
			)
			.bind(new Date().toISOString(), id)
			.run();
		await checkLow(locals.db, id);
	},
	add: async ({ request, locals }) => {
		const item = await itemByName(locals.db, String((await request.formData()).get('name') ?? ''));
		if (!item) return fail(400);
		await locals.db
			.prepare("INSERT INTO pantry (item_id, qty, level, updated_at) VALUES (?, 1, 'full', ?) ON CONFLICT(item_id) DO NOTHING")
			.bind(item.id, new Date().toISOString())
			.run();
	}
};
