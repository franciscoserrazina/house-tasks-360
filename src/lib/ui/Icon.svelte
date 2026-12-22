<script lang="ts">
	let { name, size = 24 }: { name: string; size?: number } = $props();
	const paths: Record<string, string> = {
		today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
		house: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
		shop: '<path d="M3 4h2l2.4 11h11l2-8H6.2"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/>',
		back: '<path d="M15 6l-6 6 6 6"/>',
		next: '<path d="M9 6l6 6-6 6"/>',
		plus: '<path d="M12 5v14M5 12h14"/>',
		check: '<path d="M5 12l5 5 9-10"/>',
		x: '<path d="M6 6l12 12M18 6L6 18"/>',
		edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>'
	};
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
	stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html paths[name]}</svg>
