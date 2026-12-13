import { defineEventHandler } from 'nuxt/server'
import { DeleteObjectsCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import sharp from 'sharp'
import { z } from 'zod'

const tusdPostBodySchema = z.object({
  Type: z.enum(['pre-create', 'pre-finish', 'pre-terminate']),
  Event: z.object({
    Upload: z.object({
      ID: z.string(),
      MetaData: z.object({
        id: z.string(),
      }),
      Size: z.number().nullable(),
      SizeIsDeferred: z.boolean(),
      Storage: z
        .object({
          Bucket: z.string(),
          Key: z.string(),
        })
        .nullish(),
    }),
    HTTPRequest: z.object({
      Header: z.record(z.string(), z.any()),
    }),
  }),
})

// tusd serves every finished file at its public url, whether its key is stored or not, so an image that isn't approved must be deleted
const isUploadApproved = async ({
  Bucket,
  Key,
}: {
  Bucket: string
  Key: string
}) => {
  const s3Client = useUploadS3Client()

  if (!s3Client || !openAiClient) {
    ;(import.meta.dev ? console.warn : console.error)(
      'Image moderation skipped, as the upload bucket or the OpenAI api key is not set',
    )
    return true
  }

  let isApproved = false

  try {
    const object = await s3Client.send(new GetObjectCommand({ Bucket, Key }))
    // re-encoded, so OpenAI gets a format it accepts, and anything that isn't an image fails here
    const image = await sharp(await object.Body!.transformToByteArray())
      .jpeg()
      .toBuffer()

    isApproved = !(await isModerationFlagged([
      {
        image_url: {
          url: `data:image/jpeg;base64,${image.toString('base64')}`,
        },
        type: 'image_url',
      },
    ]))

    return isApproved
  } finally {
    if (!isApproved)
      await s3Client
        .send(
          new DeleteObjectsCommand({
            Bucket,
            Delete: { Objects: [{ Key }, { Key: `${Key}.info` }] },
          }),
        )
        .catch((error: unknown) =>
          console.error('Rejected upload could not be deleted', error),
        )
  }
}

export default defineEventHandler(async (event) => {
  const body = await getBodySafe({ event, schema: tusdPostBodySchema })

  switch (body.Type) {
    case 'pre-create': {
      console.debug(
        'tusd/pre-create',
        JSON.stringify({ id: body.Event.Upload.MetaData.id }),
      )

      if (body.Event.Upload.SizeIsDeferred || !body.Event.Upload.Size) {
        throw createAppError({
          status: 400,
          statusText: "Upload size must be given and can't be deferred",
        })
      }

      const queryResult = await executeQuery(
        sql`
          SELECT EXISTS(
            SELECT 1
              FROM vibetype.upload
              WHERE
                  id = ${body.Event.Upload.MetaData.id}
                AND
                  size_byte = ${body.Event.Upload.Size}
                AND
                  storage_key IS NULL)
        `,
      )

      if (!queryResult[0]?.exists) {
        throw createAppError({
          status: 404,
          statusText: 'Upload with the given id does not exist',
        })
      }

      return {}
    }
    case 'pre-finish': {
      console.debug(
        'tusd/pre-finish',
        JSON.stringify({
          id: body.Event.Upload.MetaData.id,
          storageKey: body.Event.Upload.ID,
        }),
      )

      // if this api endpoint was public, a check for file existence and size in the storage would be needed here

      if (
        body.Event.Upload.Storage &&
        !(await isUploadApproved(body.Event.Upload.Storage))
      ) {
        // tusd answers the upload's last request with this response, and the client matches the code to show its moderation message
        return {
          HTTPResponse: { Body: MODERATION_ERROR_CODE, StatusCode: 422 },
        }
      }

      await executeQuery(
        sql`
          UPDATE vibetype.upload
            SET storage_key = ${body.Event.Upload.ID}
            WHERE
                id = ${body.Event.Upload.MetaData.id}
              AND
                size_byte = ${body.Event.Upload.Size}
              AND
                storage_key IS NULL
        `,
      )

      return {}
    }
    case 'pre-terminate': {
      console.debug(
        'tusd/pre-terminate',
        JSON.stringify({
          id: body.Event.Upload.MetaData.id,
          storageKey: body.Event.Upload.ID,
        }),
      )

      const queryResult = await executeQuery(
        sql`
          SELECT EXISTS(
            SELECT 1
              FROM vibetype.upload
                WHERE id = ${body.Event.Upload.MetaData.id})
        `,
      )

      return {
        RejectTermination:
          queryResult[0] === undefined ? true : queryResult[0].exists,
      }
    }
    default:
      throw createAppError({
        status: 500,
        statusText: 'Invalid hook name header.',
      })
  }
})
