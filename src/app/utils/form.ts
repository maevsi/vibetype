import type { AnyFormApi } from '@tanstack/vue-form'
import type { Component } from 'vue'

export type AnyVueForm = AnyFormApi & { Field: Component }

export const isFieldInvalid = (field: {
  state: { meta: { isTouched: boolean; isValid: boolean } }
}) => field.state.meta.isTouched && !field.state.meta.isValid

// for `useForm`'s `onSubmitInvalid`; searches the whole document, so on a page
// with two forms it can focus a field of the other one, which a form element
// passed in as the search root would rule out
export const focusFieldInvalid = async () => {
  await nextTick()
  document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus()
}

export const normalizeFieldErrors = (
  errors: unknown[],
): Array<{ message?: string } | undefined> =>
  errors.map((e) => {
    if (e === undefined || e === null) return undefined
    if (typeof e === 'string') return { message: e }
    if (typeof e === 'object' && 'message' in e)
      return e as { message?: string }
    return undefined
  })
