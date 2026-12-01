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
  const params = await getValidatedRouterParams(event, (data) =>
    paramsSchema.safeParse(data),
  )
  if (!params.success)
    throw createAppError({ status: 400, statusText: 'Validation Error' })

  const getServiceHref = useGetServiceHref({ event })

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

  const contentType = response.headers.get('content-type')

  if (!response.ok || !contentType || !FILE_CONTENT_TYPES.includes(contentType))
    throw createAppError({
      status: 502,
      statusText: 'The file could not be loaded.',
    })

  setHeader(
    event,
    'Cache-Control',
    `public, max-age=${FILE_CACHE_MAX_AGE_SECONDS}, immutable`,
  )
  setHeader(event, 'Content-Type', contentType)

  return Buffer.from(await response._data!.arrayBuffer())
})
