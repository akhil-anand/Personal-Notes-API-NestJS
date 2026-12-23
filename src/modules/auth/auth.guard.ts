import { CanActivate, ExecutionContext, Injectable, createParamDecorator } from '@nestjs/common'
import { AuthService } from './auth.service.js'
import type { Request } from 'express'
type AuthRequest = Request & { session: { owner: number; key: string } }
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService) {}
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthRequest>()
    req.session = this.auth.authenticate(req.headers.authorization)
    return true
  }
}
export const Session = createParamDecorator(
  (field: 'owner' | 'key', ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthRequest>().session[field],
)
