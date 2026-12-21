import { clsx } from 'clsx'
import type { ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// the design system's scales from `vibetype.css`, so that e.g. `text-body` is not merged away as a color by `text-fg-2`
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['card', 'inner', 'large', 'medium', 'pill', 'small'],
      shadow: ['bubble'],
      text: [
        'body',
        'body-small',
        'caption',
        'heading-large',
        'heading-medium',
        'headline',
        'initials',
        'initials-small',
        'initials-xs',
        'title3',
      ],
    },
  },
})

// picker and select triggers are buttons, which get the look of `Input` copied
// onto them; the dark and hover variants override shadcn's own, which a plain
// background class leaves in place
export const INPUT_LIKE_CLASS =
  'h-13 w-full justify-start rounded-medium border-0 bg-surface-raised px-6 text-start text-body text-fg-1 shadow-none ring-1 ring-line ring-inset hover:bg-surface-raised hover:text-fg-1 focus-visible:ring-2 focus-visible:ring-action-primary aria-invalid:ring-2 aria-invalid:ring-error dark:bg-surface-raised dark:hover:bg-surface-raised dark:aria-invalid:ring-error'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
