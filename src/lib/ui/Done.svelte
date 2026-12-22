<script lang="ts">
	// A round "done" button that posts to ?/done for one task.
	import { enhance } from '$app/forms';
	import Icon from './Icon.svelte';
	let { id, label }: { id: number; label: string } = $props();
	let sent = $state(false);
</script>

<form method="POST" action="?/done" use:enhance={() => { sent = true; return async ({ update }) => { await update(); sent = false; }; }}>
	<input type="hidden" name="id" value={id} />
	<button class="chk" class:on={sent} aria-label="Done: {label}">{#if sent}<Icon name="check" size={14} />{/if}</button>
</form>
