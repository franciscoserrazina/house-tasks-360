<script lang="ts">
	import { enhance } from '$app/forms';
	import { ago, localDate } from '#lib/schedule';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const t = $derived(data.task);
	const isNew = $derived(t.id === undefined);

	// svelte-ignore state_referenced_locally
	let mode = $state(data.task.mode);
	// svelte-ignore state_referenced_locally
	let remind = $state(data.task.remind);
	const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
	const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
	const picked = $derived(new Set((t.weekdays ?? '').split(',').map(Number)));
	const who = $derived(t.take_turns ? 'turns' : t.assignee_id ? String(t.assignee_id) : 'any');
	const backHref = $derived(t.room_id ? `/house/room/${t.room_id}` : '/house?tab=chores');
	const floors = $derived([...new Set(data.rooms.map((r) => r.floor))]);
</script>

<main>
	<a class="back" href={backHref}><Icon name="back" size={18} />Back</a>
	<h1 style="margin-top: 4px">{isNew ? 'New task' : t.name}</h1>
	{#if !isNew}<div class="sub" style="margin-top: 4px">Last done {ago(t.last_done_at, localDate())}</div>{/if}

	<form method="POST" action="?/save" id="task">
		<div class="card" style="margin-top: 20px">
			<label class="field"><span>Name</span><input type="text" name="name" value={t.name} required maxlength="80" /></label>
			<label class="field">
				<span>Room</span>
				<select name="room_id">
					<option value="0" selected={!t.room_id}>No room</option>
					{#each floors as f (f)}
						<optgroup label={f}>
							{#each data.rooms.filter((r) => r.floor === f) as r (r.id)}
								<option value={r.id} selected={t.room_id === r.id}>{r.name}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</label>
		</div>

		<div class="sec">Repeat</div>
		<div class="card">
			<div class="opts" role="radiogroup" aria-label="Repeat">
				<label class="opt"><input type="radio" name="mode" value="after" bind:group={mode} /><span>After done</span></label>
				<label class="opt"><input type="radio" name="mode" value="weekly" bind:group={mode} /><span>Weekdays</span></label>
				<label class="opt"><input type="radio" name="mode" value="monthly" bind:group={mode} /><span>Monthly</span></label>
			</div>
			{#if mode === 'after'}
				<label class="field"><span>Every</span><span><input type="number" name="every_days" min="1" max="365" value={t.every_days} inputmode="numeric" /> d</span></label>
			{:else if mode === 'weekly'}
				<div class="days">
					{#each days as d, i (i)}
						<label><input type="checkbox" name="wd" value={i + 1} checked={picked.has(i + 1)} aria-label={dayNames[i]} /><span>{d}</span></label>
					{/each}
				</div>
				<input type="hidden" name="every_days" value={t.every_days} />
			{:else}
				<label class="field"><span>Day of month</span><input type="number" name="month_day" min="1" max="31" value={t.month_day ?? 1} inputmode="numeric" /></label>
				<input type="hidden" name="every_days" value={t.every_days} />
			{/if}
			{#if mode !== 'monthly'}<input type="hidden" name="month_day" value={t.month_day ?? 1} />{/if}
		</div>

		<div class="sec">Who</div>
		<div class="card">
			<div class="opts" role="radiogroup" aria-label="Who">
				<label class="opt"><input type="radio" name="who" value="any" checked={who === 'any'} /><span>Either</span></label>
				{#each data.people as p (p.id)}
					<label class="opt"><input type="radio" name="who" value={p.id} checked={who === String(p.id)} /><span>{p.name}</span></label>
				{/each}
				{#if data.people.length === 2}
					<label class="opt"><input type="radio" name="who" value="turns" checked={who === 'turns'} /><span>Turns</span></label>
				{/if}
			</div>
		</div>

		<div class="sec">Reminder</div>
		<div class="card">
			<div class="opts" role="radiogroup" aria-label="Reminder">
				<label class="opt"><input type="radio" name="remind" value="off" bind:group={remind} /><span>Off</span></label>
				<label class="opt"><input type="radio" name="remind" value="due" bind:group={remind} /><span>On the day</span></label>
				<label class="opt"><input type="radio" name="remind" value="before" bind:group={remind} /><span>Before</span></label>
			</div>
			{#if remind === 'before'}
				<label class="field"><span>Days before</span><input type="number" name="remind_days" min="1" max="14" value={t.remind_days} inputmode="numeric" /></label>
			{:else}
				<input type="hidden" name="remind_days" value={t.remind_days} />
			{/if}
			{#if remind !== 'off'}
				<label class="field"><span>At</span><input type="time" name="remind_time" value={t.remind_time} /></label>
			{:else}
				<input type="hidden" name="remind_time" value={t.remind_time} />
			{/if}
		</div>

		<div class="card" style="margin-top: 12px">
			<label class="field"><span>Paused</span><input type="checkbox" name="paused" checked={!!t.paused} style="width: 22px; height: 22px" /></label>
		</div>

		{#if form?.error}<p class="late">{form.error}</p>{/if}
		<button class="btn" style="margin-top: 16px">Save</button>
	</form>

	{#if !isNew}
		<div class="sec">This time</div>
		<div class="btn-row" style="margin-top: 0">
			<form method="POST" action="?/snooze" style="flex: 1"><input type="hidden" name="days" value="1" /><button class="btn light">Snooze 1 d</button></form>
			<form method="POST" action="?/snooze" style="flex: 1"><input type="hidden" name="days" value="3" /><button class="btn light">3 d</button></form>
			{#if t.last_done_at}
				<form method="POST" action="?/undo" use:enhance style="flex: 1"><button class="btn light">Undo done</button></form>
			{/if}
		</div>
		<form method="POST" action="?/delete" onsubmit={(e) => { if (!confirm('Delete this task?')) e.preventDefault(); }}>
			<button class="btn danger" style="margin-top: 24px">Delete task</button>
		</form>
	{/if}
</main>
