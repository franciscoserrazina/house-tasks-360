<script lang="ts">
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i = $derived(data.item);
	// svelte-ignore state_referenced_locally
	let kind = $state(data.item.kind);
</script>

<main>
	<a class="back" href="/shop/pantry"><Icon name="back" size={18} />Pantry</a>
	<h1 style="margin-top: 4px">{i.name}</h1>

	<form method="POST" action="?/save">
		<div class="card" style="margin-top: 20px">
			<label class="field"><span>Name</span><input type="text" name="name" value={i.name} required /></label>
			<label class="field">
				<span>Aisle</span>
				<select name="aisle_id">
					{#each data.aisles as a (a.id)}<option value={a.id} selected={i.aisle_id === a.id}>{a.name}</option>{/each}
				</select>
			</label>
			<label class="field">
				<span>Kept in</span>
				<select name="place">
					{#each ['fridge', 'freezer', 'cupboard', 'other'] as p (p)}<option value={p} selected={i.place === p}>{p[0].toUpperCase() + p.slice(1)}</option>{/each}
				</select>
			</label>
		</div>

		<div class="sec">Track as</div>
		<div class="card">
			<div class="opts" role="radiogroup" aria-label="Track as">
				<label class="opt"><input type="radio" name="kind" value="count" bind:group={kind} /><span>Count</span></label>
				<label class="opt"><input type="radio" name="kind" value="level" bind:group={kind} /><span>Full / low / out</span></label>
			</div>
			{#if kind === 'count'}
				<label class="field"><span>Unit</span><input type="text" name="unit" value={i.unit ?? ''} placeholder="pcs" style="flex: 0 0 110px" /></label>
				{#if data.pantry}
					<label class="field"><span>Back on list at</span><input type="number" name="min_qty" min="0" step="1" value={data.pantry.min_qty} inputmode="numeric" /></label>
				{/if}
			{/if}
		</div>

		{#if form?.error}<p class="late">{form.error}</p>{/if}
		<button class="btn" style="margin-top: 16px">Save</button>
	</form>

	<div class="btn-row" style="margin-top: 24px">
		<form method="POST" action="?/toList" style="flex: 1"><button class="btn light">Add to list</button></form>
		{#if data.pantry}
			<form method="POST" action="?/removeFromPantry" style="flex: 1"><button class="btn danger">Remove</button></form>
		{/if}
	</div>
</main>
