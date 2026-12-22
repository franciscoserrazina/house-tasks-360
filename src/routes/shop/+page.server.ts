import { fail } from '@sveltejs/kit';
import { ids } from '#lib/server/house';
import { addToList, itemByName } from '#lib/server/pantry';
import type { Actions, PageServerLoad } from './$types';

interface Entry {
	id: number;
	item_id: number;
	name: string;
	unit: string | null;
	qty: number | null;
	source: string;
	note: string | null;
	ticked: number;
	aisle: string | null;
	aisle_pos: number | null;
}

export const load: PageServerLoad = async ({ locals }) => {
	const [entries, catalogue] = await Promise.all([
		locals.db
			.prepare(
				`SELECT e.id, e.item_id, i.name, i.unit, e.qty, e.source, e.note, e.ticked, a.name AS aisle, a.position AS aisle_pos
				 FROM list_entries e JOIN items i ON i.id = e.item_id LEFT JOIN aisles a ON a.id = i.aisle_id
				 ORDER BY COALESCE(a.position, 999), i.name`
			)
			.all<Entry>(),
		locals.db.prepare('SELECT name FROM items ORDER BY name').all<{ name: string }>()
	]);
	const open = entries.results.filter((e) => !e.ticked);
	const aisles: { name: string; items: Entry[] }[] = [];
	for (const e of open) {
		const name = e.aisle ?? 'Other';
		const g = aisles.find((a) => a.name === name);
		if (g) g.items.push(e);
		else aisles.push({ name, items: [e] });
	}
	return {
		aisles,
		cart: entries.results.filter((e) => e.ticked),
		count: open.length,
		catalogue: catalogue.results.map((c) => c.name)
	};
};

export const actions: Actions = {
	add: async ({ request, locals }) => {
		const raw = String((await request.formData()).get('name') ?? '').trim();
		// "2 milk" or "milk 2" sets an amount
		const m = raw.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/) ?? raw.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)$/);
		let name = raw;
		let qty: number | null = null;
		if (m) {
			const [a, b] = /^\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
			name = a;
			qty = Number(b.replace(',', '.'));
		}
		const item = await itemByName(locals.db, name);
		if (!item) return fail(400);
		await addToList(locals.db, item.id, { qty, by: locals.person!.id });
	},
	tick: async ({ request, locals }) => {
		const f = await request.formData();
		await locals.db
			.prepare('UPDATE list_entries SET ticked = ? WHERE id = ?')
			.bind(f.get('on') === '1' ? 1 : 0, Number(f.get('id')))
			.run();
	},
	remove: async ({ request, locals }) => {
		const list = ids(await request.formData());
		if (!list.length) return fail(400);
		await locals.db.batch(list.map((id) => locals.db.prepare('DELETE FROM list_entries WHERE id = ?').bind(id)));
	},
	finish: async ({ locals }) => {
		const db = locals.db;
		const now = new Date().toISOString();
		// ticked items go into the pantry: counts add up, levels go back to full
		await db.batch([
			db.prepare(
				`INSERT INTO pantry (item_id, qty, level, updated_at)
				 SELECT e.item_id, COALESCE(e.qty, 1), 'full', ?1 FROM list_entries e WHERE e.ticked = 1
				 ON CONFLICT(item_id) DO UPDATE SET
				   qty = pantry.qty + excluded.qty, level = 'full', updated_at = excluded.updated_at`
			).bind(now),
			db.prepare('DELETE FROM list_entries WHERE ticked = 1')
		]);
	}
};
