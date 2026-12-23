import { BadRequestException } from '@nestjs/common'
import { z } from 'zod'
export function validate<T>(schema: z.ZodType<T>, value: unknown) {
  const parsed = schema.safeParse(value)
  if (!parsed.success)
    throw new BadRequestException(
      parsed.error.issues.map((i) => i.path.join('.') + ' ' + i.message),
    )
  return parsed.data
}
export const credentials = z.strictObject({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(12).max(128),
})
export const note = z.strictObject({
  title: z.string().trim().min(1).max(150),
  content: z.string().max(10000),
})
export const patch = note.partial().refine((data) => Object.keys(data).length > 0)
export type NoteInput = z.infer<typeof note>
