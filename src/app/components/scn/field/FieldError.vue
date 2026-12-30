<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed, useId } from 'vue'
import { cn } from '@/utils/shadcn'
import { useFieldDescribedBy } from '.'

const props = defineProps<{
  class?: HTMLAttributes['class']
  errors?: Array<{ message?: string } | undefined>
}>()

const content = computed(() => {
  if (!props.errors || props.errors.length === 0) return null

  if (props.errors.length === 1 && props.errors[0]?.message) {
    return props.errors[0].message
  }

  return props.errors.some((e) => e?.message) ? props.errors : null
})

const id = useId()
useFieldDescribedBy(id)
</script>

<template>
  <div
    v-if="$slots.default || content"
    :id
    :class="
      cn(
        'flex items-start gap-2 px-1 pt-1 text-body-small text-error motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in',
        props.class,
      )
    "
    data-slot="field-error"
    role="alert"
  >
    <AppIconStateError aria-hidden="true" class="mt-0.5 size-4 shrink-0" />
    <div class="min-w-0 flex-1">
      <slot v-if="$slots.default" />

      <template v-else-if="typeof content === 'string'">
        {{ content }}
      </template>

      <ul v-else-if="Array.isArray(content)" class="flex flex-col gap-1">
        <li v-for="(error, index) in content" :key="index">
          {{ error?.message }}
        </li>
      </ul>
    </div>
  </div>
</template>
