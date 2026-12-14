<script lang="ts">
	import { cn } from '$lib/utils';

	export type SelectOption = {
		value: string;
		label: string;
		disabled?: boolean;
	};

	interface Props {
		id?: string;
		name?: string;
		label?: string;
		placeholder?: string;
		options: SelectOption[];
		value?: string;
		disabled?: boolean;
		required?: boolean;
		class?: string;
		labelClass?: string;
		selectClass?: string;
		helpClass?: string;
		helpText?: string;
		error?: string;
		onChange?: (value: string, event: Event) => void;
		onBlur?: (event: FocusEvent) => void;
	}

	let {
		id,
		name,
		label,
		placeholder = 'Select an option',
		options,
		value = $bindable(''),
		disabled = false,
		required = false,
		class: className,
		labelClass,
		selectClass,
		helpClass,
		helpText,
		error,
		onChange,
		onBlur,
	}: Props = $props();

	function handleChange(event: Event) {
		onChange?.(value, event);
	}
</script>

<div class={cn('flex w-full flex-col gap-1.5', className)}>
	{#if label}
		<label for={id} class={cn('text-foreground text-sm font-medium', labelClass)}>
			{label}
		</label>
	{/if}

	<div class="relative">
		<select
			{id}
			{name}
			bind:value
			{disabled}
			{required}
			aria-invalid={Boolean(error)}
			aria-describedby={id && (error ? `${id}-error` : helpText ? `${id}-help` : undefined)}
			class={cn(
				'bg-control w-full appearance-none rounded border-(length:--spacing-border) px-3 py-2 pr-8 text-base font-medium text-ellipsis transition-colors outline-none',
				'focus:bg-active',
				error ? 'border-invalid' : 'border-outline focus:border-focus',
				disabled && 'border-divider bg-background text-foreground/60 cursor-not-allowed',
				selectClass
			)}
			onchange={handleChange}
			onblur={onBlur}
		>
			{#if placeholder}
				<option
					class="disabled:text-foreground/50 w-full text-base font-medium"
					value=""
					disabled={required}
				>
					{placeholder}
				</option>
			{/if}

			{#each options as option (option.value)}
				<option
					class="disabled:text-foreground/50 w-full text-base font-medium last:rounded-b-sm"
					value={option.value}
					disabled={option.disabled}
				>
					{option.label}
				</option>
			{/each}
		</select>

		<span
			aria-hidden="true"
			class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px]"
		>
			▼
		</span>
	</div>

	{#if error}
		<p id={id ? `${id}-error` : undefined} class={cn('text-invalid text-xs', helpClass)}>{error}</p>
	{:else if helpText}
		<p id={id ? `${id}-help` : undefined} class={cn('text-muted text-xs', helpClass)}>
			{helpText}
		</p>
	{/if}
</div>
