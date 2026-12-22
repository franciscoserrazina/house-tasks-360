<script lang="ts">
	import { page } from '$app/state';
	import { ago, dueLabel } from '#lib/schedule';
	import Bar from '#lib/ui/Bar.svelte';
	import Done from '#lib/ui/Done.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tab = $derived(page.url.searchParams.get('tab') === 'chores' ? 'chores' : 'rooms');
	const roomLine = (r: { due: number; count: number; last: string | null }) =>
		[r.due ? `${r.due} due` : '', !r.count ? 'no tasks' : r.last ? `cleaned ${ago(r.last, data.today)}` : 'not started']
			.filter(Boolean)
			.join(' · ');
	const color = (id: number | null) => data.people.find((p) => p.id === id)?.color;
</script>

<main>
	<div class="head">
		<h1>House</h1>
		<a href="/house/setup" class="sub" style="padding: 8px 0">Edit</a>
	</div>
	<div class="seg">
		<a href="/house" class:on={tab === 'rooms'} data-sveltekit-replacestate>Rooms</a>
		<a href="/house?tab=chores" class:on={tab === 'chores'} data-sveltekit-replacestate>Chores{data.choresDue ? ` · ${data.choresDue}` : ''}</a>
	</div>

	{#if tab === 'rooms'}
		{#each data.floors as f (f.id)}
			{#if f.rooms.length}
				<div class="sec">{f.name}</div>
				<div class="card">
					{#each f.rooms as r (r.id)}
						<a class="row" href="/house/room/{r.id}" style="min-height: 60px">
							<span class="grow">
								<span style="font-weight: 500">{r.name}</span>
								<span class="sub" class:late={r.due > 0}>{roomLine(r)}</span>
							</span>
							<Bar fill={r.fill} />
						</a>
					{/each}
				</div>
			{/if}
		{/each}
	{:else}
		<div class="sec">Chores</div>
		<div class="card">
			{#each data.chores as t (t.id)}
				<div class="row" style="opacity: {t.paused ? 0.5 : 1}">
					<Done id={t.id} label={t.name} />
					<a class="grow" href="/house/task/{t.id}" style="color: inherit">
						<span>{t.name}</span>
						<span class="sub">{t.paused ? 'paused' : ago(t.last_done_at, data.today)}</span>
					</a>
					{#if t.next}<span class="dot" style="background: {color(t.next)}"></span>{/if}
					{#if !t.paused}<span class="sub" class:late={t.status.isDue && t.status.daysLeft < 0}>{dueLabel(t.status)}</span>{/if}
				</div>
			{/each}
			<a class="row" href="/house/task/new"><Icon name="plus" size={20} /><span>New chore</span></a>
		</div>
	{/if}
</main>
