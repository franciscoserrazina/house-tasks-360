export interface Person {
	id: number;
	email: string;
	name: string;
	color: string;
}

export interface TaskRow {
	id: number;
	room_id: number | null;
	name: string;
	mode: 'after' | 'weekly' | 'monthly';
	every_days: number;
	weekdays: string | null;
	month_day: number | null;
	assignee_id: number | null;
	take_turns: number;
	remind: 'off' | 'due' | 'before';
	remind_days: number;
	remind_time: string;
	snoozed_until: string | null;
	paused: number;
	starts_on: string | null;
	last_done_at: string | null;
	last_done_by: number | null;
	position: number;
}

export interface Item {
	id: number;
	name: string;
	aisle_id: number | null;
	kind: 'count' | 'level';
	unit: string | null;
	place: 'fridge' | 'freezer' | 'cupboard' | 'other';
}
