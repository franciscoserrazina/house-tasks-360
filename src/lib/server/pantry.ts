import type { Item } from './types';

export async function itemByName(db: D1Database, raw: string): Promise<Item | null> {
	const name = raw.trim().replace(/\s+/g, ' ');
	if (!name) return null;
	const found = await db.prepare('SELECT * FROM items WHERE name = ?').bind(name).first<Item>();
	if (found) return found;
	const other = await db.prepare("SELECT id FROM aisles WHERE name = 'Other'").first<{ id: number }>();
	return db
		.prepare('INSERT INTO items (name, aisle_id) VALUES (?, ?) RETURNING *')
		.bind(name, other?.id ?? null)
		.first<Item>();
}

export async function addToList(
	db: D1Database,
	itemId: number,
	opts: { qty?: number | null; source?: 'manual' | 'low' | 'recipe'; note?: string | null; by?: number | null } = {}
) {
	await db
		.prepare(
			`INSERT INTO list_entries (item_id, qty, source, note, added_by) VALUES (?, ?, ?, ?, ?)
			 ON CONFLICT(item_id) DO UPDATE SET ticked = 0,
			   qty = COALESCE(excluded.qty, list_entries.qty),
			   note = COALESCE(excluded.note, list_entries.note)`
		)
		.bind(itemId, opts.qty ?? null, opts.source ?? 'manual', opts.note ?? null, opts.by ?? null)
		.run();
}

/** Puts an item back on the list when it runs low. */
export async function checkLow(db: D1Database, itemId: number) {
	const row = await db
		.prepare('SELECT i.kind, p.qty, p.level, p.min_qty FROM pantry p JOIN items i ON i.id = p.item_id WHERE p.item_id = ?')
		.bind(itemId)
		.first<{ kind: string; qty: number; level: string; min_qty: number }>();
	if (!row) return;
	const low = row.kind === 'level' ? row.level !== 'full' : row.qty <= row.min_qty;
	if (low) {
		await db
			.prepare("INSERT INTO list_entries (item_id, source) VALUES (?, 'low') ON CONFLICT(item_id) DO NOTHING")
			.bind(itemId)
			.run();
	}
}
