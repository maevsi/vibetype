import { verify } from 'node:crypto'

import { $fetch } from 'ofetch'
import { z } from 'zod'

export const snsMessageSchema = z.object({
  Message: z.string(),
  MessageId: z.string(),
  Signature: z.string(),
  SignatureVersion: z.enum(['1', '2']),
  SigningCertURL: z.url(),
  Subject: z.string().optional(),
  SubscribeURL: z.url().optional(),
  Timestamp: z.string(),
  Token: z.string().optional(),
  TopicArn: z.string(),
  Type: z.enum([
    'Notification',
    'SubscriptionConfirmation',
    'UnsubscribeConfirmation',
  ]),
})

export type SnsMessage = z.infer<typeof snsMessageSchema>

// https://docs.aws.amazon.com/sns/latest/dg/sns-verify-signature-of-message.html
const getSnsStringToSign = (message: SnsMessage) =>
  (message.Type === 'Notification'
    ? ([
        'Message',
        'MessageId',
        'Subject',
        'Timestamp',
        'TopicArn',
        'Type',
      ] as const)
    : ([
        'Message',
        'MessageId',
        'SubscribeURL',
        'Timestamp',
        'Token',
        'TopicArn',
        'Type',
      ] as const)
  )
    .filter((key) => message[key] !== undefined)
    .map((key) => `${key}\n${message[key]}\n`)
    .join('')

export const isSnsUrl = (url: string) => {
  const { hostname, protocol } = new URL(url)

  return (
    protocol === 'https:' && /^sns\.[a-z0-9-]+\.amazonaws\.com$/.test(hostname)
  )
}

export const isSnsSignatureValid = (message: SnsMessage, certificate: string) =>
  verify(
    message.SignatureVersion === '1' ? 'RSA-SHA1' : 'RSA-SHA256',
    Buffer.from(getSnsStringToSign(message)),
    certificate,
    Buffer.from(message.Signature, 'base64'),
  )

const snsCertificates = new Map<string, Promise<string>>()

export const isSnsMessageAuthentic = async (message: SnsMessage) => {
  const url = message.SigningCertURL

  if (!isSnsUrl(url) || !new URL(url).pathname.endsWith('.pem')) return false

  if (!snsCertificates.has(url))
    snsCertificates.set(
      url,
      $fetch(url, { responseType: 'text' }).catch((error: unknown) => {
        snsCertificates.delete(url)
        throw error
      }),
    )

  return isSnsSignatureValid(message, await snsCertificates.get(url)!)
}
