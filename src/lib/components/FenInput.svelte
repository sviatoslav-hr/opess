<script lang="ts">
	import { isFenValid } from '$lib/chess/fen';
	import { cn, debounce } from '$lib/utils';

	interface Props {
		id?: string;
		class?: string;
		value: string;
		disabled?: boolean;
		onChange?: (fen: string) => void;
	}

	const generatedId = $props.id();
	let { id = generatedId, class: className, value, disabled = false, onChange }: Props = $props();
	let draft = $derived(value);
	let isValid = $state(true);

	const debouncedValidate = debounce((newValue: string) => {
		if (isFenValid(newValue)) {
			isValid = true;
			onChange?.(newValue);
		} else {
			isValid = false;
		}
	}, 300);

	$effect(() => {
		// An opening can disable editing without changing the starting FEN.
		if (disabled) draft = value;
		if (draft === value) isValid = true;
		else debouncedValidate(draft);
		return debouncedValidate.cancel;
	});
</script>

<textarea
	{id}
	bind:value={draft}
	{disabled}
	aria-invalid={!isValid}
	class={cn(
		'max-w-50 resize-none rounded border-(length:--spacing-border) px-3 py-2 outline-0',
		isValid ? 'border-teal-700' : 'border-red-500',
		disabled && 'cursor-not-allowed opacity-60',
		className
	)}
	rows={3}></textarea>
