<script lang="ts">
	import type { Opening } from '$lib/chess/openings';
	import Select, { type SelectOption } from './Select.svelte';

	interface Props {
		openings: Opening[];
		selectedId: string | null;
		disabled?: boolean;
		onSelected?: (opening: Opening) => void;
	}
	const { openings, selectedId, disabled = false, onSelected }: Props = $props();

	let options: SelectOption[] = $derived.by(() =>
		openings.map((opening) => ({
			value: opening.id,
			label: opening.name,
		}))
	);

	function handleChange(value: string) {
		const opening = openings.find((o) => o.id === value);
		if (opening) {
			onSelected?.(opening);
		}
	}
</script>

<Select
	{options}
	value={selectedId ?? undefined}
	{disabled}
	placeholder="Select Opening"
	onChange={handleChange}
	required
></Select>
