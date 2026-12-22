<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import Icon from '#lib/ui/Icon.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const tabs = [
		{ href: '/', icon: 'today', label: 'Today' },
		{ href: '/house', icon: 'house', label: 'House' },
		{ href: '/shop', icon: 'shop', label: 'Shop' }
	];
	const active = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
</script>

<svelte:head>
	<title>Casa</title>
</svelte:head>

{@render children()}

{#if page.url.pathname !== '/welcome'}
	<nav class="tabs">
		{#each tabs as t (t.href)}
			<a href={t.href} class:on={active(t.href)} aria-label={t.label} aria-current={active(t.href) ? 'page' : undefined}>
				<Icon name={t.icon} /><i></i>
			</a>
		{/each}
	</nav>
{/if}
