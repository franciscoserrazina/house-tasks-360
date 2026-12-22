<script lang="ts">
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let color = $state(data.person?.color ?? data.colors.find((c) => !c.taken)?.c ?? '#2563EB');
</script>

<main>
	{#if data.person}<a class="back" href="/">Done</a>{/if}
	<h1>{data.person ? 'You' : 'Welcome'}</h1>
	<p class="sub">{data.email}</p>

	<form method="POST" action="?/save">
		<div class="card" style="margin-top: 24px">
			<label class="field"><span>Name</span><input type="text" name="name" value={data.person?.name ?? ''} required autocomplete="given-name" /></label>
			<div class="field">
				<span>Colour</span>
				<div style="display: flex; gap: 10px">
					{#each data.colors as { c, taken } (c)}
						<label style="position: relative">
							<input class="sr" type="radio" name="color" value={c} bind:group={color} disabled={taken} />
							<span aria-hidden="true" style="display: block; width: 32px; height: 32px; border-radius: 16px; background: {c}; opacity: {taken ? 0.2 : 1}; box-shadow: {color === c ? `0 0 0 3px #fff, 0 0 0 5px ${c}` : 'none'}"></span>
						</label>
					{/each}
				</div>
			</div>
		</div>
		{#if form?.error}<p class="late">{form.error}</p>{/if}
		<button class="btn" style="margin-top: 16px">Save</button>
	</form>

	{#if data.dev}
		<form method="POST" action="?/switch" style="margin-top: 32px">
			<button class="btn light">Switch person (local only)</button>
		</form>
	{/if}
</main>
