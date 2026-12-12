import { generateKeyPairSync, sign } from 'node:crypto'

import { describe, expect, test } from 'vitest'

import {
  isSnsSignatureValid,
  isSnsUrl,
  type SnsMessage,
} from '#src/server/utils/sns'

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
})
const certificate = publicKey.export({ format: 'pem', type: 'spki' }).toString()

const message: SnsMessage = {
  Message: '{"notificationType":"Bounce"}',
  MessageId: '22b80b92-fdea-4c2c-8f9d-bdfb0c7bf324',
  Signature: '',
  SignatureVersion: '2',
  SigningCertURL:
    'https://sns.eu-central-1.amazonaws.com/SimpleNotificationService-0000.pem',
  Timestamp: '2026-12-12T00:00:00.000Z',
  TopicArn: 'arn:aws:sns:eu-central-1:123456789012:ses',
  Type: 'Notification',
}

const signed = (stringToSign: string) => ({
  ...message,
  Signature: sign('RSA-SHA256', Buffer.from(stringToSign), privateKey).toString(
    'base64',
  ),
})

describe('isSnsSignatureValid', () => {
  test('accepts a message signed over the documented string', () => {
    expect(
      isSnsSignatureValid(
        signed(
          `Message\n${message.Message}\nMessageId\n${message.MessageId}\nTimestamp\n${message.Timestamp}\nTopicArn\n${message.TopicArn}\nType\n${message.Type}\n`,
        ),
        certificate,
      ),
    ).toBe(true)
  })

  test('rejects a message whose content changed after signing', () => {
    expect(
      isSnsSignatureValid(
        {
          ...signed(
            `Message\n${message.Message}\nMessageId\n${message.MessageId}\nTimestamp\n${message.Timestamp}\nTopicArn\n${message.TopicArn}\nType\n${message.Type}\n`,
          ),
          Message: '{"notificationType":"Complaint"}',
        },
        certificate,
      ),
    ).toBe(false)
  })
})

describe('isSnsUrl', () => {
  test('accepts only https urls on an SNS host', () => {
    expect(isSnsUrl(message.SigningCertURL)).toBe(true)
    expect(isSnsUrl('http://sns.eu-central-1.amazonaws.com/a.pem')).toBe(false)
    expect(
      isSnsUrl('https://sns.eu-central-1.amazonaws.com.evil.example/a.pem'),
    ).toBe(false)
    expect(
      isSnsUrl('https://evil.example/sns.eu-central-1.amazonaws.com'),
    ).toBe(false)
  })
})
