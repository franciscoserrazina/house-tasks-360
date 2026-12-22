<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let input = $state<HTMLInputElement>();

	const amount = (e: { qty: number | null; unit: string | null }) =>
		e.qty === null ? '' : `${e.qty}${e.unit ? ' ' + e.unit : ''}`;
</script>

{#snippet entry(e: (typeof data.cart)[number])}
	<div class="row" style="min-height: 48px">
		<form method="POST" action="?/tick" use:enhance>
			<input type="hidden" name="id" value={e.id} />
			<input type="hidden" name="on" value={e.ticked ? '0' : '1'} />
			<button class="chk" class:on={!!e.ticked} aria-label="{e.ticked ? 'Untick' : 'In cart'}: {e.name}">
				{#if e.ticked}<Icon name="check" size={14} />{/if}
			</button>
		</form>
		<span class="grow" style="opacity: {e.ticked ? 0.5 : 1}">
			<span style:text-decoration={e.ticked ? 'line-through' : 'none'}>{e.name}</span>
			{#if e.note}<span class="sub" style="color: var(--accent)">{e.note}</span>
			{:else if e.source === 'low'}<span class="sub">low</span>{/if}
		</span>
		<span class="sub">{amount(e)}</span>
		<form method="POST" action="?/remove" use:enhance>
			<input type="hidden" name="id" value={e.id} />
			<button aria-label="Remove {e.name}" style="width: 36px; height: 36px; border: 0; background: none; color: #a5a5a0; display: grid; place-items: center; cursor: pointer"><Icon name="x" size={16} /></button>
		</form>
	</div>
{/snippet}

<main>
	<h1>Shop</h1>
	<div class="seg">
		<a href="/shop" class="on">List{data.count ? ` · ${data.count}` : ''}</a>
		<a href="/shop/pantry">Pantry</a>
	</div>

	<form method="POST" action="?/add" class="add"
		use:enhance={() => async ({ update }) => { await update(); input?.focus(); }}>
		<Icon name="plus" size={18} />
		<input bind:this={input} name="name" placeholder="Add item" aria-label="Add item" list="catalogue" autocomplete="off" required />
		<datalist id="catalogue">{#each data.catalogue as n (n)}<option value={n}></option>{/each}</datalist>
	</form>

	{#each data.aisles as a (a.name)}
		<div class="sec" style="margin-top: 20px">{a.name}</div>
		<div class="card">{#each a.items as e (e.id)}{@render entry(e)}{/each}</div>
	{:else}
		{#if !data.cart.length}<p class="sub" style="margin: 24px 4px">List is empty.</p>{/if}
	{/each}

	{#if data.cart.length}
		<div class="sec" style="margin-top: 20px">In cart</div>
		<div class="card">{#each data.cart as e (e.id)}{@render entry(e)}{/each}</div>
		<form method="POST" action="?/finish" use:enhance>
			<button class="btn" style="margin-top: 12px">Finish · {data.cart.length} to pantry</button>
		</form>
	{/if}
</main>
