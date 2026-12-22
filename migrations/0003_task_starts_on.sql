-- The day a task's current schedule took effect. Weekday and monthly tasks count
-- from here until they are first done, so a missed first day shows as late.
ALTER TABLE tasks ADD COLUMN starts_on TEXT;
UPDATE tasks SET starts_on = date('now');
