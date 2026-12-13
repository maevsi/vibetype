import { defineEventHandler, getRouterParams } from 'nuxt/server'
import { $fetch } from 'ofetch'
import { z } from 'zod'

// uploads are immutable, as a replaced image gets a new storage key
const FILE_CACHE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7
// served from the site's own origin, so a type a browser would execute, like html or svg, must never pass
const FILE_CONTENT_TYPES = [
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
]

// tusd's id: a hexadecimal object name, followed by the multipart upload id for the s3 store
const paramsSchema = z.object({
  key: z.string().regex(/^[0-9a-f]{32}(?:\+[\w.-]{1,512})?$/),
})

// The OG image renderer fetches a relative image path in process, whereas a public tusd url leaves the server and can be refused by the proxy in front of it, leaving the image out.
export default defineEventHandler(async (event) => {
  const params = paramsSchema.safeParse(
    getRouterParams(event, { decode: true }),
  )
  if (!params.success)
    throw createAppError({ status: 400, statusText: 'Validation Error' })

  const getServiceHref = useGetServiceHref()

  // no client headers or cookies are forwarded
  const response = await $fetch.raw(
    `${getServiceHref({ name: 'tusd' })}/files/${params.data.key}`,
    {
      ignoreResponseError: true,
      responseType: 'blob',
      timeout: 5000,
    },
  )

  if (response.status === 404)
    throw createAppError({ status: 404, statusText: 'Not Found' })

  if (!response.ok || !response._data)
    throw createAppError({
      status: 502,
      statusText: 'The file could not be loaded.',
    })

  const data = new Uint8Array(await response._data.arrayBuffer())
  const contentTypeHeader = response.headers.get('content-type')
  // uploads stored without `filetype` metadata are served as `application/octet-stream`, so their bytes tell the type instead
  const contentType =
    contentTypeHeader && FILE_CONTENT_TYPES.includes(contentTypeHeader)
      ? contentTypeHeader
      : getImageMimeType(data)

  if (!contentType)
    throw createAppError({
      status: 502,
      statusText: 'The file could not be loaded.',
    })

  event.res.headers.set(
    'Cache-Control',
    `public, max-age=${FILE_CACHE_MAX_AGE_SECONDS}, immutable`,
  )
  event.res.headers.set('Content-Type', contentType)

  return Buffer.from(data)
})
