<script setup lang="ts">
withDefaults(
  defineProps<{
    /** Label text (optional if using label slot) */
    label?: string
    /** Show required asterisk after label */
    required?: boolean
  }>(),
  {
    required: false
  }
)
</script>

<template>
  <div class="@container min-w-0">
    <div class="flex flex-col gap-1.5 @lg:flex-row @lg:items-center @lg:gap-4">
      <label
        v-if="label || $slots.label"
        class="text-sm text-muted-foreground @lg:w-52 @lg:shrink-0"
      >
        <slot name="label">{{ label }}</slot>
        <span v-if="required" class="text-destructive"> *</span>
      </label>
      <div class="flex-1 min-w-0 w-full">
        <slot />
      </div>
    </div>
  </div>
</template>
