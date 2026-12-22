-- People: one row per login email (Cloudflare Access).
CREATE TABLE people (
	id INTEGER PRIMARY KEY,
	email TEXT NOT NULL UNIQUE,
	name TEXT NOT NULL,
	color TEXT NOT NULL
);

CREATE TABLE floors (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE rooms (
	id INTEGER PRIMARY KEY,
	floor_id INTEGER NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
	name TEXT NOT NULL,
	position INTEGER NOT NULL DEFAULT 0
);

-- mode 'after': due every_days after it was last done (cleaning).
-- mode 'weekly': due on the listed weekdays (1 = Mon … 7 = Sun), e.g. '2,5'.
-- mode 'monthly': due on month_day each month.
CREATE TABLE tasks (
	id INTEGER PRIMARY KEY,
	room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
	name TEXT NOT NULL,
	mode TEXT NOT NULL DEFAULT 'after' CHECK (mode IN ('after', 'weekly', 'monthly')),
	every_days INTEGER NOT NULL DEFAULT 7,
	weekdays TEXT,
	month_day INTEGER,
	assignee_id INTEGER REFERENCES people(id) ON DELETE SET NULL,
	take_turns INTEGER NOT NULL DEFAULT 0,
	remind TEXT NOT NULL DEFAULT 'off' CHECK (remind IN ('off', 'due', 'before')),
	remind_days INTEGER NOT NULL DEFAULT 1,
	remind_time TEXT NOT NULL DEFAULT '09:00',
	snoozed_until TEXT,
	paused INTEGER NOT NULL DEFAULT 0,
	last_done_at TEXT,
	last_done_by INTEGER REFERENCES people(id) ON DELETE SET NULL,
	position INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX tasks_room ON tasks(room_id);

CREATE TABLE task_log (
	id INTEGER PRIMARY KEY,
	task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
	person_id INTEGER REFERENCES people(id) ON DELETE SET NULL,
	done_at TEXT NOT NULL
);
CREATE INDEX task_log_task ON task_log(task_id, done_at);

CREATE TABLE aisles (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	position INTEGER NOT NULL DEFAULT 0
);

-- kind 'count': exact amount (eggs, tins). kind 'level': full / low / out (oil, rice).
CREATE TABLE items (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL UNIQUE COLLATE NOCASE,
	aisle_id INTEGER REFERENCES aisles(id) ON DELETE SET NULL,
	kind TEXT NOT NULL DEFAULT 'count' CHECK (kind IN ('count', 'level')),
	unit TEXT,
	place TEXT NOT NULL DEFAULT 'cupboard' CHECK (place IN ('fridge', 'freezer', 'cupboard', 'other')),
	photo_key TEXT
);

-- An item is "in the pantry" when it has a row here.
CREATE TABLE pantry (
	item_id INTEGER PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
	qty REAL NOT NULL DEFAULT 0,
	level TEXT NOT NULL DEFAULT 'full' CHECK (level IN ('full', 'low', 'out')),
	min_qty REAL NOT NULL DEFAULT 0,
	updated_at TEXT
);

CREATE TABLE list_entries (
	id INTEGER PRIMARY KEY,
	item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
	qty REAL,
	source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'low', 'recipe')),
	note TEXT,
	ticked INTEGER NOT NULL DEFAULT 0,
	added_by INTEGER REFERENCES people(id) ON DELETE SET NULL,
	added_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE UNIQUE INDEX list_one_per_item ON list_entries(item_id);
