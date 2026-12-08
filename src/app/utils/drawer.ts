import type { InjectionKey } from 'vue'

/** Whether links inside a drawer replace its history entry, so a back navigation from their target skips the drawer. */
export const drawerLinkReplaceKey: InjectionKey<boolean> =
  Symbol('drawerLinkReplace')
