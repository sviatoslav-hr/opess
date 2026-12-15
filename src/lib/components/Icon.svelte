<script lang="ts">
	import { cn } from '$lib/utils';
	import type { IconName } from './Icon';

	interface Props {
		name: IconName;
		class?: string;
	}
	const { name, class: classInput }: Props = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	stroke-linecap="round"
	stroke-linejoin="round"
	class={cn('h-6 w-6 fill-none stroke-current stroke-2', classInput)}
>
	{#if name === 'undo'}
		<path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
	{:else if name === 'redo'}
		<path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
	{:else if name === 'restart'}
		<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
	{:else if name === 'play'}
		<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
	{:else if name === 'rotate'}
		<path d="m2 8 3-3 3 3" />
		<path d="M14 19H7a2 2 0 0 1-2-2V5" />
		<path d="m22 16-3 3-3-3" />
		<path d="M10 5h7a2 2 0 0 1 2 2v12" />
	{:else if name === 'close'}
		<path d="M6 6l12 12M18 6 6 18" />
	{:else if name === 'coordinates'}
		<path d="M3 9h18" /><path d="M9 3v18" /><rect x="3" y="3" width="18" height="18" rx="2" />
	{:else if name === 'edit'}
		<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path
			d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"
		/>
	{:else if name === 'chess-queen'}
		<path d="m10.68 5.499-.996 4.982a.65.65 0 0 1-1.131.295L5.885 7.663" /><path
			d="m13.32 5.5.995 4.98a.65.65 0 0 0 1.131.296l2.668-3.113"
		/><path d="M20.428 8.952 17.5 18" /><path
			d="M4 20a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"
		/><path d="M6.5 18 3.571 8.952" /><circle cx="12" cy="4" r="2" /><circle
			cx="20"
			cy="7"
			r="2"
		/><circle cx="4" cy="7" r="2" />
	{:else if name === 'arrow-left'}
		<path
			d="M10.793 19.793a.707.707 0 0 0 1.207-.5V16a1 1 0 0 1 1-1h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1h-6a1 1 0 0 1-1-1V4.707a.707.707 0 0 0-1.207-.5l-6.94 6.94a1.207 1.207 0 0 0 0 1.707z"
		/>
	{:else}
		<path d="M12 15c0-2.48 5-2.99 5-6.5a5 4.5 0 0 0-10 0" /><path d="M12 20h.01" />
	{/if}
</svg>
