<script lang="ts">
	import { enhance } from '$app/forms';
	import { dueLabel } from '#lib/schedule';
	import Done from '#lib/ui/Done.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const dateLabel = $derived(
		new Date(data.today + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
	);
	const color = (id: number | null) => (data.people ?? []).find((p) => p.id === id)?.color;
</script>

<main>
	<div class="head">
		<div>
			<div class="sub">{dateLabel}</div>
			<h1 style="margin-top: 4px">Today</h1>
		</div>
		<a href="/welcome" aria-label="Your profile" style="padding: 10px"><span class="dot" style="width: 14px; height: 14px; border-radius: 7px; background: {data.me.color}"></span></a>
	</div>

	<div class="sec">Due</div>
	<div class="card">
		{#each data.due as t (t.id)}
			<div class="row">
				<Done id={t.id} label={t.name} />
				<a class="grow" href="/house/task/{t.id}" style="color: inherit">
					<span>{t.name}</span>
					{#if t.room}<span class="sub">{t.room}</span>{/if}
				</a>
				{#if t.next}<span class="dot" style="background: {color(t.next)}" title="Next up"></span>{/if}
				<span class="sub" class:late={t.status.daysLeft < 0}>{dueLabel(t.status)}</span>
			</div>
		{:else}
			<div class="empty">Nothing due. Nice.</div>
		{/each}
	</div>

	{#if data.notStarted}
		<a class="card row" href="/house" style="margin-top: 12px">
			<span class="grow"><span>{data.notStarted} tasks not started</span><span class="sub">Tick what's already clean to start the clock</span></span>
		</a>
	{/if}

	{#if data.low.length}
		<div class="sec">Running low</div>
		<form method="POST" action="?/addLow" use:enhance style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center">
			{#each data.low as i (i.id)}
				<input type="hidden" name="id" value={i.id} />
				<span style="background: #fff; border-radius: 20px; padding: 8px 14px; font-size: 14px">{i.name}</span>
			{/each}
			<button class="chip" style="background: none; color: var(--accent)">Add all to list</button>
		</form>
	{/if}
</main>
