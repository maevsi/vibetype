import { useRuntimeConfig } from 'nuxt/server'
import { SESv2Client, GetAccountCommand } from '@aws-sdk/client-sesv2'
import { S3Client } from '@aws-sdk/client-s3'
import { fromIni } from '@aws-sdk/credential-providers'

export const sesClient = new SESv2Client({
  credentials: fromIni({ profile: 'stomper' }),
  region: process.env.AWS_REGION || 'eu-central-1',
})

export const getMailsSentLast24Hours = async () => {
  const getAccountCommand = new GetAccountCommand({})
  const { SendQuota } = await sesClient.send(getAccountCommand)

  return SendQuota?.SentLast24Hours
}

let uploadS3Client: S3Client | undefined

// undefined while tusd's bucket isn't configured, as in a frontend-only development setup
export const useUploadS3Client = () => {
  const { endpoint, region } = useRuntimeConfig()[SITE_NAME].upload.s3

  if (!endpoint) return

  uploadS3Client ??= new S3Client({
    credentials: fromIni({ profile: 'upload' }),
    endpoint,
    forcePathStyle: true, // MinIO serves buckets under a path, not a subdomain
    region,
  })

  return uploadS3Client
}
