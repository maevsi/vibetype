import { defineEventHandler, getQuery } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  const { operationName, variables } = getQuery(event)

  return await getTestingGraphqlResult({
    event,
    operationName,
    variables:
      typeof variables === 'string' ? JSON.parse(variables) : undefined,
  })
})
