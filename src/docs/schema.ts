import type { ApiBodyOptions } from '@nestjs/swagger'
import { z } from 'zod'
import { credentials, note } from '../common/utils/validation.js'
function body(schema: z.ZodType) {
  const { properties, required } = z.toJSONSchema(schema, { target: 'openapi-3.0', io: 'input' })
  return {
    schema: { type: 'object', properties, required, additionalProperties: false },
  } as ApiBodyOptions
}
export const credentialsBody = body(credentials)
export const createBody = body(note)
export const updateBody = body(note.partial())
