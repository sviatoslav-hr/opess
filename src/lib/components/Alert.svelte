<script lang="ts">
	import { cn } from '$lib/utils';
	import { cva } from 'class-variance-authority';
	import type { Snippet } from 'svelte';

	export type AlertVariant = 'info' | 'success' | 'error';
	export interface AlertInfo {
		type: AlertVariant;
		text: string;
	}
	const alertVariants = cva(
		'rounded-md border-(length:--spacing-border) px-3 py-2 text-base wrap-break-word',
		{
			variants: {
				variant: {
					info: 'border-info-border bg-info text-info-text',
					success: 'border-success-border bg-success text-success-text',
					error: 'border-danger-border bg-danger text-danger-text',
				},
			},
			defaultVariants: {
				variant: 'info',
			},
		}
	);

	interface Props {
		class?: string;
		variant?: AlertVariant;
		children: Snippet;
	}
	let { class: classInput, variant = 'info', children }: Props = $props();
	let className = $derived(cn(alertVariants({ variant, className: classInput })));
</script>

<div class={className}>
	{@render children()}
</div>
