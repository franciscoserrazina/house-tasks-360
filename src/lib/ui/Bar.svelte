<script lang="ts">
	import { fillColor } from '#lib/schedule';
	let { fill }: { fill: number } = $props();
</script>

<span class="bar" role="img" aria-label="{Math.round(Math.min(fill, 1) * 100)}% of the way to due">
	<span class={fillColor(fill)} style="width: {fill <= 0 ? 0 : Math.min(100, Math.max(6, fill * 100))}%"></span>
</span>
