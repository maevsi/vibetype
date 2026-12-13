import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  await turnstileVerify(event)
  const body = await getBodySafe({ event, schema: schemaFormIssue })
  const { createTicket } = useZammad()

  await createTicket({
    body: `Description: ${body.itemDescription}\n\nName: ${body.userName || ''}\nEmail: ${body.userEmailAddress || ''}`,
    customerEmailAddress: body.userEmailAddress,
    title: `Bug Report: ${body.itemDescription.substring(0, 100)}`,
  })
})
