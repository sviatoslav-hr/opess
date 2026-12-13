<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Snippet } from 'svelte';
	import type { IconName } from './Icon';
	import Icon from './Icon.svelte';

	interface Props {
		type?: 'button' | 'submit' | 'reset';
		variant?: 'default' | 'outlined' | 'transparent' | 'danger';
		class?: string;
		disabled?: boolean;
		icon?: IconName;
		onClick?: (event: MouseEvent) => void;
		children?: Snippet;
	}

	let {
		type = 'button',
		variant = 'default',
		class: classInput,
		disabled = false,
		icon,
		onClick,
		children,
	}: Props = $props();
</script>

<button
	{type}
	{disabled}
	class={cn(
		'inline-flex content-center items-center justify-center gap-2 rounded border-(length:--spacing-border) px-3 py-2 text-base font-medium transition-colors hover:cursor-pointer disabled:opacity-50 disabled:hover:cursor-not-allowed',
		{
			'border-teal-500 bg-teal-900 not-disabled:hover:bg-teal-800': variant === 'default',
			'border-teal-500 bg-transparent not-disabled:hover:bg-teal-800': variant === 'outlined',
			'border-transparent bg-transparent not-disabled:hover:border-teal-500 not-disabled:hover:bg-teal-800':
				variant === 'transparent',
			'border-red-500/50 bg-red-900/50 text-red-200 not-disabled:hover:bg-red-700/50':
				variant === 'danger',
		},
		classInput
	)}
	onclick={onClick}
>
	{#if icon != null}
		<Icon class="h-5 w-5" name={icon} />
	{/if}
	{#if children}
		{@render children()}
	{/if}
</button>
