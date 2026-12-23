import type { INestApplication } from '@nestjs/common'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import type { Settings } from '../../config/environment.js'
export function http(app: INestApplication, env: Settings) {
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }))
  app.use(
    pinoHttp({
      level: env.LOG_LEVEL,
      serializers: {
        req: (req) => ({ id: req.id, method: req.method }),
        res: (res) => ({ status: res.statusCode }),
      },
    }),
  )
  app.enableCors({ origin: env.CORS_ORIGIN ?? false })
  app.use(['/auth', '/notes'], rateLimit({ windowMs: 60000, limit: 120 }))
  app.use(['/auth/login', '/auth/register'], rateLimit({ windowMs: 60000, limit: 10 }))
}
