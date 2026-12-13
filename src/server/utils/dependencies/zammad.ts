import { useRuntimeConfig } from 'nuxt/server'
import { $fetch } from 'ofetch'

const getZammadConfig = () => {
  const runtimeConfigZammad = useRuntimeConfig().vibetype.zammad

  if (!runtimeConfigZammad.apiToken) {
    ;(import.meta.dev ? console.warn : console.error)(
      'Zammad api token not set',
    )
    return
  }

  if (runtimeConfigZammad.apiToken === DARGSTACK_SECRET_UNUSED_THIRD_PARTY) {
    console.warn('Zammad api token not set in stack as provided by third party')
    return
  }

  if (!runtimeConfigZammad.url) {
    ;(import.meta.dev ? console.warn : console.error)('Zammad url not set')
    return
  }

  return {
    apiToken: runtimeConfigZammad.apiToken,
    url: runtimeConfigZammad.url,
  }
}

export const zammadConfig = getZammadConfig()

export const useZammad = () => {
  const runtimeConfig = useRuntimeConfig()

  if (!zammadConfig)
    throw createAppError({
      status: 500,
      statusText: 'Zammad uninitialized',
    })

  const { apiToken, url } = zammadConfig

  const createTicket = async ({
    attachments,
    body,
    customerEmailAddress,
    title,
  }: {
    attachments?: { data: string; filename: string; 'mime-type': string }[]
    body: string
    customerEmailAddress?: string
    title: string
  }) => {
    const response = await $fetch(new URL('/api/v1/tickets', url).toString(), {
      body: {
        article: {
          attachments,
          body,
          internal: false,
          // with a customer sender, zammad shows the ticket's customer as the author instead of the api user
          sender: 'Customer',
          subject: title,
          type: 'web',
        },
        customer_id: `guess:${customerEmailAddress || 'noreply@vibetype.app'}`,
        group_id: runtimeConfig.vibetype.zammad.groupId,
        title,
      },
      headers: {
        Authorization: `Token token=${apiToken}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    return response
  }

  return {
    createTicket,
  }
}
