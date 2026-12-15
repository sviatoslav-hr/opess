<script lang="ts">
	import Alert, { type AlertInfo } from '$lib/components/Alert.svelte';
	import Button from '$lib/components/Button.svelte';
	import { cn } from '$lib/utils';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';

	interface Props {
		alert: AlertInfo | null;
		onDismiss: () => void;
		/** Set to zero to require manual dismissal. */
		durationMs?: number;
		class?: string;
	}

	let { alert, onDismiss, durationMs = 4000, class: classInput }: Props = $props();
	let hovered = $state(false);
	let focused = $state(false);
	let visibility = $state<DocumentVisibilityState>('visible');

	$effect(() => {
		if (!alert) {
			hovered = focused = false;
			return;
		}
		if (durationMs <= 0 || hovered || focused || visibility !== 'visible') return;
		const timer = setTimeout(onDismiss, durationMs);
		return () => clearTimeout(timer);
	});
</script>

<svelte:document bind:visibilityState={visibility} />

<div
	class={cn(
		'pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-50 flex justify-center px-4',
		classInput
	)}
>
	<div class="sr-only" role="status" aria-atomic="true">
		{#if alert}
			{#key alert}{alert.text}{/key}
		{/if}
	</div>
	{#if alert}
		<div
			role="presentation"
			class="pointer-events-auto w-fit max-w-lg min-w-0"
			in:fly={{ y: '-150%', duration: prefersReducedMotion.current ? 0 : 220 }}
			out:fly={{ y: '-150%', duration: prefersReducedMotion.current ? 0 : 440 }}
			onfocusin={() => (focused = true)}
			onfocusout={() => (focused = false)}
			onpointerenter={(event) => (hovered = event.pointerType === 'mouse')}
			onpointerleave={() => (hovered = false)}
		>
			<Alert variant={alert.type} class="flex items-center gap-2 py-0 pr-0 shadow-lg">
				<span aria-hidden="true" class="min-w-0 py-2">{alert.text}</span>
				<Button
					variant="transparent"
					icon="close"
					class="relative m-2.5 size-6 shrink-0 border-0 p-0 after:absolute after:-inset-2.5 focus-visible:outline-2 focus-visible:outline-current not-disabled:hover:bg-current/10"
					onClick={onDismiss}
				>
					<span class="sr-only">Dismiss notification</span>
				</Button>
			</Alert>
		</div>
	{/if}
</div>
