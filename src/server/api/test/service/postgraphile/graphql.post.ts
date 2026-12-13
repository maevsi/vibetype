import { defineEventHandler } from 'nuxt/server'
import { z } from 'zod'

const bodySchema = z.object({
  operationName: z.unknown(),
  variables: z.unknown(),
})

export default defineEventHandler(async (event) => {
  const { operationName, variables } = await getBodySafe({
    event,
    schema: bodySchema,
  })

  return await getTestingGraphqlResult({ event, operationName, variables })
})
