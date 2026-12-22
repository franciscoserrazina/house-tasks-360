<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const label = (p: string) => p[0].toUpperCase() + p.slice(1);
	const levelText = { full: 'Full', low: 'Low', out: 'Out' };
</script>

<main>
	<h1>Shop</h1>
	<div class="seg">
		<a href="/shop">List</a>
		<a href="/shop/pantry" class="on">Pantry</a>
	</div>

	<div class="chips">
		<a class="chip" class:on={!data.filter} href="/shop/pantry" data-sveltekit-replacestate>All</a>
		{#each data.places as p (p)}
			<a class="chip" class:on={data.filter === p} href="/shop/pantry?place={p}" data-sveltekit-replacestate>{label(p)}</a>
		{/each}
	</div>

	{#each data.groups as g (g.place)}
		<div class="sec" style="margin-top: 20px">{label(g.place)}</div>
		<div class="card">
			{#each g.items as i (i.id)}
				<div class="row" style="min-height: 52px">
					<a class="grow" href="/shop/item/{i.id}" style="color: inherit">
						<span>{i.name}</span>
					</a>
					{#if i.kind === 'count'}
						<form method="POST" action="?/step" use:enhance class="step">
							<input type="hidden" name="id" value={i.id} />
							<button name="delta" value="-1" aria-label="One less {i.name}">−</button>
							<span class:late={i.qty <= i.min_qty}>{i.qty}{#if i.unit}&nbsp;<span class="sub">{i.unit}</span>{/if}</span>
							<button name="delta" value="1" aria-label="One more {i.name}">+</button>
						</form>
					{:else}
						<form method="POST" action="?/level" use:enhance>
							<input type="hidden" name="id" value={i.id} />
							<button class="pill {i.level}" aria-label="{i.name}: {levelText[i.level]}. Tap to change">{levelText[i.level]}</button>
						</form>
					{/if}
				</div>
			{/each}
		</div>
	{/each}
	{#if data.empty}<p class="sub" style="margin: 24px 4px">Empty. Finish a shop, or add what you have.</p>{/if}

	<form method="POST" action="?/add" use:enhance class="add" style="margin-top: 20px">
		<Icon name="plus" size={18} />
		<input name="name" placeholder="Add to pantry" aria-label="Add to pantry" autocomplete="off" required />
	</form>
</main>
