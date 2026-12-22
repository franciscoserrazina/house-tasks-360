import { localDate, nextPerson, status, type Status } from '#lib/schedule';
import type { TaskRow } from './types';

export type TaskView = TaskRow & { status: Status; next: number | null };

export function view(tasks: TaskRow[], peopleIds: number[], today = localDate()): TaskView[] {
	return tasks.map((t) => ({ ...t, status: status(t, today), next: nextPerson(t, peopleIds) }));
}

export async function markDone(db: D1Database, taskIds: number[], personId: number) {
	if (!taskIds.length) return;
	const now = new Date().toISOString();
	await db.batch(
		taskIds.flatMap((id) => [
			db
				.prepare('UPDATE tasks SET last_done_at = ?, last_done_by = ?, snoozed_until = NULL WHERE id = ?')
				.bind(now, personId, id),
			db.prepare('INSERT INTO task_log (task_id, person_id, done_at) VALUES (?, ?, ?)').bind(id, personId, now)
		])
	);
}

export function ids(form: FormData, name = 'id'): number[] {
	return form
		.getAll(name)
		.map(Number)
		.filter((n) => Number.isInteger(n) && n > 0);
}
