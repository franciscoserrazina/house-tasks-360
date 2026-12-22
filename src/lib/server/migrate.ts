// Applies migrations/*.sql on first request, so deploying is one step.
const files = import.meta.glob('/migrations/*.sql', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

export function statements(sql: string): string[] {
	return sql
		.split('\n')
		.filter((line) => !line.trim().startsWith('--'))
		.join('\n')
		.split(/;\s*(?:\n|$)/)
		.map((s) => s.trim())
		.filter(Boolean);
}

let done: Promise<void> | null = null;

export function migrate(db: D1Database): Promise<void> {
	done ??= run(db).catch((e) => {
		done = null;
		throw e;
	});
	return done;
}

async function run(db: D1Database) {
	await db.prepare('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)').run();
	const { results } = await db.prepare('SELECT name FROM _migrations').all<{ name: string }>();
	const applied = new Set(results.map((r) => r.name));

	for (const path of Object.keys(files).sort()) {
		const name = path.split('/').pop()!;
		if (applied.has(name)) continue;
		// one batch = one transaction: the migration and its bookkeeping row land together
		await db.batch([
			...statements(files[path]).map((s) => db.prepare(s)),
			db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)').bind(name, new Date().toISOString())
		]);
	}
}
