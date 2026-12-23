import { z } from 'zod'
export const config = z.object({
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DB_PATH: z.string().min(1).default('notes.sqlite'),
  CORS_ORIGIN: z
    .url({ protocol: /^https?$/ })
    .refine((v) => new URL(v).origin === v)
    .optional(),
  LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
})
export type Settings = z.infer<typeof config>
