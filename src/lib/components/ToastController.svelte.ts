import { createContext } from 'svelte';
import { errorAlert, successAlert } from '$lib/components/Alert';
import type { AlertInfo } from '$lib/components/Alert.svelte';

export class ToastController {
	current = $state.raw<AlertInfo | null>(null);

	success(text: string) {
		this.current = successAlert(text);
	}

	error(text: string) {
		this.current = errorAlert(text);
	}

	dismiss() {
		this.current = null;
	}
}

export const [getToast, setToast] = createContext<ToastController>();
