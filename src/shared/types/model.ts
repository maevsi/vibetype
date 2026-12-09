import type { Language } from '~~/gql/generated/graphql'
import type { SITE_NAME } from '~~/node/static'

export type uuid = string

export type Jwt = {
  attendances: uuid[]
  exp: number
  guests: uuid[]
  jti: uuid
  language?: Language | null
  role: `${typeof SITE_NAME}_account` | `${typeof SITE_NAME}_anonymous`
  sub: string
  username: string
}
