import { getValidatedQuery, readValidatedBody } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { ZodType, infer as Infer } from 'zod'

export const getBodySafe = async <T extends ZodType>({
  event,
  schema,
}: {
  event: RequestEvent
  schema: T
}) => await readValidatedBody(event, getValidator(schema))

export const getQuerySafe = async <T extends ZodType>({
  event,
  schema,
}: {
  event: RequestEvent
  schema: T
}) => await getValidatedQuery(event, getValidator(schema))

const getValidator =
  <T extends ZodType>(schema: T) =>
  (data: unknown) => {
    const validationResult = schema.safeParse(data)
    if (!validationResult.success)
      throw createAppError({
        message: validationResult.error.issues
          .map((issue) => issue.message)
          .join(', '),
        status: 400,
        statusText: 'Validation Error',
      })
    return validationResult.data as Infer<T>
  }
