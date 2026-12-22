<script lang="ts">
	import { enhance } from '$app/forms';
	import { ago, dueLabel, repeatLabel } from '#lib/schedule';
	import Done from '#lib/ui/Done.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const color = (id: number | null) => data.people.find((p) => p.id === id)?.color;
	const active = $derived(data.tasks.filter((t) => !t.paused));
	const shortDay = (d: string) =>
		new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
</script>

<main>
	<a class="back" href="/house"><Icon name="back" size={18} />House</a>
	<div class="head" style="margin-top: 4px">
		<h1>{data.room.name}</h1>
		<span class="sub" style="padding-bottom: 6px">{data.room.floor}</span>
	</div>

	<div class="sec">Tasks</div>
	<div class="card">
		{#each data.tasks as t (t.id)}
			<div class="row" style="min-height: 60px; opacity: {t.paused ? 0.5 : 1}">
				<Done id={t.id} label={t.name} />
				<a class="grow" href="/house/task/{t.id}" style="color: inherit">
					<span>{t.name}</span>
					<span class="sub" style="display: flex; align-items: center; gap: 6px">
						{repeatLabel(t)} · {ago(t.last_done_at, data.today)}
						{#if t.last_done_by}<span class="dot" style="width: 6px; height: 6px; background: {color(t.last_done_by)}"></span>{/if}
					</span>
				</a>
				<span class="sub" class:late={!t.paused && t.status.isDue && t.status.daysLeft < 0}>{t.paused ? 'paused' : dueLabel(t.status)}</span>
			</div>
		{/each}
		<a class="row" href="/house/task/new?room={data.room.id}"><Icon name="plus" size={20} /><span>New task</span></a>
	</div>

	{#if active.length}
		<form method="POST" action="?/done" use:enhance>
			{#each active as t (t.id)}<input type="hidden" name="id" value={t.id} />{/each}
			<button class="btn" style="margin-top: 12px">Clean all</button>
		</form>
	{/if}

	{#if data.history.length}
		<div class="sec">History</div>
		<div class="card">
			{#each data.history as h (h.day + h.person_id)}
				<div class="row">
					<span class="sub" style="width: 52px; flex: none">{shortDay(h.day)}</span>
					<span class="grow">{h.names.length > 3 ? `${h.names.length} tasks` : h.names.join(', ')}</span>
					<span class="dot" style="width: 6px; height: 6px; background: {color(h.person_id)}"></span>
				</div>
			{/each}
		</div>
	{/if}
</main>
