import type { Client } from '@urql/vue'
import type { Ref } from 'vue'

// in `shared/` because typed `$fetch` also type-checks server handlers in the app context
declare module '@nuxt/schema' {
  interface RequestEventContext {
    $platform?: string
    $setCookies?: string[]
    $timeZone?: string
    $urql: Ref<Client>
  }
}

// the app types its request event as Nitro's, whose context does not extend Nuxt's
declare module 'nitro/h3' {
  interface H3EventContext {
    $platform?: string
    $setCookies?: string[]
    $timeZone?: string
    $urql: Ref<Client>
  }
}

export {}
