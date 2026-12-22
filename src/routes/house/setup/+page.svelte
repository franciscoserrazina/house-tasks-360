<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const confirmDelete = (what: string) => (e: SubmitEvent) => {
		if (!confirm(`Delete ${what}?`)) e.preventDefault();
	};
	const iconBtn = 'width: 40px; height: 40px; border: 0; background: none; color: var(--muted); display: grid; place-items: center; cursor: pointer';
</script>

<main>
	<a class="back" href="/house"><Icon name="back" size={18} />House</a>
	<h1 style="margin-top: 4px">Setup</h1>
	{#if form?.error}<p class="late">{form.error}</p>{/if}

	{#each data.floors as f (f.id)}
		<div class="sec" style="display: flex; align-items: center; justify-content: space-between">
			<form method="POST" action="?/renameFloor" use:enhance style="display: flex; flex: 1">
				<input type="hidden" name="id" value={f.id} />
				<input name="name" value={f.name} aria-label="Floor name" onchange={(e) => e.currentTarget.form?.requestSubmit()}
					style="border: 0; background: none; font: inherit; letter-spacing: inherit; text-transform: uppercase; color: inherit; padding: 0; flex: 1" />
			</form>
			{#if !f.rooms.length}
				<form method="POST" action="?/deleteFloor" use:enhance onsubmit={confirmDelete(f.name)}>
					<input type="hidden" name="id" value={f.id} />
					<button style={iconBtn} aria-label="Delete {f.name}"><Icon name="x" size={18} /></button>
				</form>
			{/if}
		</div>
		<div class="card">
			{#each f.rooms as r (r.id)}
				<div class="row">
					<form method="POST" action="?/renameRoom" use:enhance style="display: flex; flex: 1">
						<input type="hidden" name="id" value={r.id} />
						<input name="name" value={r.name} aria-label="Room name" onchange={(e) => e.currentTarget.form?.requestSubmit()}
							style="border: 0; background: none; flex: 1; font-size: 16px; padding: 6px 0" />
					</form>
					<span class="sub">{r.tasks}</span>
					<form method="POST" action="?/deleteRoom" use:enhance onsubmit={confirmDelete(`${r.name} and its ${r.tasks} tasks`)}>
						<input type="hidden" name="id" value={r.id} />
						<button style={iconBtn} aria-label="Delete {r.name}"><Icon name="x" size={18} /></button>
					</form>
				</div>
			{/each}
			<form method="POST" action="?/addRoom" use:enhance class="row">
				<input type="hidden" name="floor_id" value={f.id} />
				<Icon name="plus" size={20} />
				<input name="name" placeholder="Add room" aria-label="New room on {f.name}" style="border: 0; flex: 1; font-size: 16px; outline: 0" />
			</form>
		</div>
	{/each}

	<form method="POST" action="?/addFloor" use:enhance class="add" style="margin-top: 24px">
		<Icon name="plus" size={18} />
		<input name="name" placeholder="Add floor" aria-label="New floor" />
	</form>
	<p class="sub" style="margin: 16px 4px">Changes save as you type. Tasks are edited from each room.</p>
</main>
