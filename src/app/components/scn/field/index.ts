import type { VariantProps } from 'class-variance-authority'
import type { InjectionKey, Ref } from 'vue'
import { cva } from 'class-variance-authority'
import { inject, onBeforeUnmount, onMounted } from 'vue'

export const fieldVariants = cva('group/field relative flex w-full gap-2', {
  variants: {
    orientation: {
      vertical: ['flex-col [&>*]:w-full [&>.sr-only]:w-auto'],
      horizontal: [
        'flex-row items-center',
        '[&>[data-slot=field-label]]:flex-auto',
        'has-[>[data-slot=field-content]]:items-start has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
      ],
      responsive: [
        'flex-col [&>*]:w-full [&>.sr-only]:w-auto @md/field-group:flex-row @md/field-group:items-center @md/field-group:[&>*]:w-auto',
        '@md/field-group:[&>[data-slot=field-label]]:flex-auto',
        '@md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
      ],
    },
  },
  defaultVariants: {
    orientation: 'vertical',
  },
})

export type FieldVariants = VariantProps<typeof fieldVariants>

// the ids of the field's hint and error lines, which describe its text control
export const fieldDescribedByKey: InjectionKey<Ref<string[]>> =
  Symbol('fieldDescribedBy')

export const useFieldDescribedBy = (id: string) => {
  const describedBy = inject(fieldDescribedByKey, undefined)

  onMounted(() => describedBy?.value.push(id))
  onBeforeUnmount(() => {
    if (!describedBy) return

    describedBy.value = describedBy.value.filter((idOther) => idOther !== id)
  })
}

// for a text control: its own `aria-describedby` and its field's hint and error lines, called while rendering as attributes are not reactive
export const useFieldControlDescribedBy = () => {
  const describedBy = inject(fieldDescribedByKey, undefined)

  return (describedByOwn: unknown) =>
    [describedByOwn, ...(describedBy?.value ?? [])].filter(Boolean).join(' ') ||
    undefined
}

export { default as Field } from './Field.vue'
export { default as FieldContent } from './FieldContent.vue'
export { default as FieldDescription } from './FieldDescription.vue'
export { default as FieldError } from './FieldError.vue'
export { default as FieldGroup } from './FieldGroup.vue'
export { default as FieldLabel } from './FieldLabel.vue'
export { default as FieldLegend } from './FieldLegend.vue'
export { default as FieldSeparator } from './FieldSeparator.vue'
export { default as FieldSet } from './FieldSet.vue'
export { default as FieldTitle } from './FieldTitle.vue'
