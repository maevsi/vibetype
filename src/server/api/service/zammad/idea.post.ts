import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  await turnstileVerify(event)
  const body = await getBodySafe({ event, schema: schemaFormIdea })
  const { createTicket } = useZammad()

  await createTicket({
    body: `Description: ${body.itemDescription}\n\nName: ${body.userName || ''}\nEmail: ${body.userEmailAddress || ''}`,
    customerEmailAddress: body.userEmailAddress,
    title: `Feature Request: ${body.itemDescription.substring(0, 100)}`,
  })
})
