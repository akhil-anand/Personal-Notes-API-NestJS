import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { Response } from 'express'
@Catch()
export class Errors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>()
    if (error instanceof HttpException) {
      const payload = error.getResponse()
      return response
        .status(error.getStatus())
        .json(typeof payload === 'string' ? { message: payload } : payload)
    }
    response.status(500).json({ message: 'Internal server error' })
  }
}
