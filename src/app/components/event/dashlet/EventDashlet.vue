<template>
  <!-- a fact is a line: icon, the fact and a gray line under it, with the line between facts starting at the fact -->
  <div
    class="relative flex min-h-15 items-center gap-3 py-2 before:absolute before:inset-x-0 before:top-0 before:left-8 before:hidden before:h-px before:bg-border not-first:before:block"
    data-slot="event-dashlet"
  >
    <!-- the fact says in words what the icon shows -->
    <span
      aria-hidden="true"
      class="flex size-5 shrink-0 items-center justify-center [&_svg]:size-5"
    >
      <slot name="icon" />
    </span>
    <div class="flex min-w-0 flex-1 flex-col text-headline text-pretty">
      <slot />
      <span v-if="$slots.description" class="text-body-small text-fg-2">
        <slot name="description" />
      </span>
    </div>
  </div>
</template>
