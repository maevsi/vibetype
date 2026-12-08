export {
  CACHE_VERSION,
  COOKIE_CONTROL_CONSENT_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  EVENT_INGEST_CONSENT_COOKIE_NAME,
  EVENT_INGEST_IMAGE_REQUEST_SIZE_MAXIMUM,
  FEATURE_FLAGS_COOKIE_ID,
  FEATURE_FLAGS_COOKIE_NAME,
  GTAG_COOKIE_ID,
  IS_IN_FRONTEND_DEVELOPMENT,
  IS_IN_STACK,
  IS_NITRO_OPENAPI_ENABLED,
  LOCKDOWN_MODE_DISMISSED_COOKIE_NAME,
  PRODUCTION_HOST,
  SITE_NAME,
  TESTING_COOKIE_NAME,
  THEME_COLOR,
  TIMEZONE_COOKIE_NAME,
  TURNSTILE_HEADER_NAME,
} from '~~/node/static'

export const COOKIE_SAME_SITE = 'lax' as const // cannot be `strict` as this would block cookies when coming from external sources
export const EVENT_STREAM_DEDUPE_TTL_SECONDS =
  60 * 60 * 24 /* redelivery window */
export const ITEMS_PER_PAGE = 10
export const ITEMS_PER_PAGE_LARGE = 100
// lists that render only once complete load in pages this large, so the server, which fetches the first page only, renders most of them complete instead of as a loader
export const ITEMS_PER_PAGE_COMPLETE = 1000
export const JWT_ALGORITHM = 'ES256'
export type LOCALE_CODES = 'de' | 'en'
export const MAEVSI_EMAIL_RATE_LIMIT_PER_DAY = 150
export const MAEVSI_EMAIL_RATE_LIMIT_PER_SECOND = 14
export const MODERATION_ERROR_CODE = 'VTMOD'
// OpenAI's high detail scales the shorter side to 768 pixels, which a portrait poster within 2048 pixels still reaches
export const POSTER_SIZE_MAXIMUM = 2048
export const POSTGRES_INTEGER_MAXIMUM = Math.pow(2, 31) - 1
export const REGEX_SLUG = /^[-A-Za-z0-9]+$/
export const REGEX_UPPERCASE_NONE = /^[^A-Z]+$/
export const REGEX_URL_HTTPS = /^https:\/\//
export const REGEX_UUID =
  /^[a-z0-9]{8}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{12}$/
export const SEO_META_TWITTER_SITE = '@maev_si'
// the target outlives the tab, as the verification link of a registration opens in a new one
export const SIGN_IN_TARGET_STORAGE_KEY = 'sign-in-target'
export const STATE_KEY_BOTTOM_BAR_COUNT = 'layoutBottomBarCount'
export const STATE_KEY_EVENT_IMPORTED = 'eventImported'
export const STATE_KEY_NOW = 'dateTimeNow'
export const STATE_KEY_POSTER_PICKED = 'posterPicked'
export const STATE_KEY_TIME_ZONE = 'dateTimeTimeZone'
export const STATE_LOADING_IDS_NAME = 'loadingIds'
export const EVENT_INGEST_CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year
export const FEATURE_FLAGS_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year
export const LOCKDOWN_MODE_DISMISSED_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year
// before the mocked events of `testingGraphql.ts`, which start in mid 2030
export const TESTING_NOW = '2030-01-01T09:00:00.000Z'
export const THEME_COLOR_DARK = '#121312'
export const TITLE_TEMPLATE = ({
  siteName,
  title,
}: {
  siteName: string
  title?: string
}) => (title && title !== siteName ? `${title} · ${siteName}` : siteName)
export const TURNSTILE_HEADER_KEY = 'X-Turnstile-Key'
