<script lang="ts">
	import Toast from '$lib/components/Toast.svelte';
	import { setToast, ToastController } from '$lib/components/ToastController.svelte';
	import '../app.css';

	let { children } = $props();
	const toast = new ToastController();
	setToast(toast);
</script>

<div class="flex min-h-dvh flex-col justify-between" data-env={PUBLIC_NODE_ENV}>
	{@render children()}
	<Toast
		alert={toast.current}
		durationMs={toast.current?.type === 'error' ? 2000 : 1000}
		onDismiss={() => toast.dismiss()}
	/>
</div>
