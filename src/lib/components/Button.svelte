<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Snippet } from 'svelte';
	import type { IconName } from './Icon';
	import Icon from './Icon.svelte';

	interface Props {
		type?: 'button' | 'submit' | 'reset';
		variant?: 'default' | 'outlined' | 'transparent' | 'danger' | 'success';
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
			'border-outline bg-control not-disabled:hover:bg-active': variant === 'default',
			'border-outline bg-transparent not-disabled:hover:bg-active': variant === 'outlined',
			'border-transparent bg-transparent not-disabled:hover:border-outline not-disabled:hover:bg-active':
				variant === 'transparent',
			'border-danger-border bg-danger text-danger-text not-disabled:hover:bg-danger-hover':
				variant === 'danger',
			'border-success-border bg-success text-success-text not-disabled:hover:bg-success-hover':
				variant === 'success',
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
