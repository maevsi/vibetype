<template>
  <TabsRoot v-model="model">
    <TabsList
      :aria-label="ariaLabel"
      class="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-line)]"
    >
      <TabsTrigger
        v-for="item in items"
        :key="item.value"
        :class="
          cn(
            'inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2 text-body whitespace-nowrap transition-colors hover:text-fg-1',
            isFilled && 'flex-1 justify-center',
            model === item.value
              ? 'border-action-primary text-fg-1'
              : 'border-transparent text-fg-2',
          )
        "
        :value="item.value"
      >
        <component
          :is="item.icon"
          v-if="item.icon"
          aria-hidden="true"
          :class="cn('size-5', item.iconClass)"
        />
        {{ item.label }}
      </TabsTrigger>
    </TabsList>
  </TabsRoot>
</template>

<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'

import { TabsList, TabsRoot, TabsTrigger } from 'reka-ui'

import { cn } from '@/utils/shadcn'

export interface AppTabsItem<T extends string = string> {
  icon?: Component | string
  iconClass?: string
  label: string
  value: T
}

const { isFilled = false } = defineProps<{
  ariaLabel: string
  isFilled?: boolean
  items: AppTabsItem<T>[]
}>()

const model = defineModel<T>({ required: true })
</script>
