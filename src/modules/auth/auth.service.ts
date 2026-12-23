import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common'
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { AuthRepository } from './auth.repository.js'
import { validate, credentials } from '../../common/utils/validation.js'

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  )
}
function digest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
@Injectable()
export class AuthService {
  constructor(private repo: AuthRepository) {}
  async register(body: unknown) {
    const { email, password } = validate(credentials, body)
    const salt = randomBytes(16).toString('hex')
    const hash = await derive(password, salt)
    if (!this.repo.register(email, salt + ':' + hash.toString('hex')))
      throw new ConflictException('Email already registered')
    return { email }
  }
  async login(body: unknown) {
    const { email, password } = validate(credentials, body)
    const user = this.repo.user(email)
    const [salt, stored] = user?.password.split(':') ?? ['missing', '00'.repeat(64)]
    const key = await derive(password, salt)
    if (!timingSafeEqual(key, Buffer.from(stored, 'hex')) || !user)
      throw new UnauthorizedException('Invalid credentials')
    const token = randomBytes(32).toString('base64url')
    const expires = Date.now() + 3600000
    this.repo.save(digest(token), user.id, expires)
    return { accessToken: token, expiresAt: new Date(expires).toISOString() }
  }
  authenticate(header?: string) {
    const token = header?.match(/^Bearer ([A-Za-z0-9_-]{43})$/i)?.[1]
    if (!token) throw new UnauthorizedException()
    const key = digest(token)
    const owner = this.repo.owner(key)
    if (!owner) throw new UnauthorizedException()
    return { owner, key }
  }
  logout(key: string) {
    this.repo.revoke(key)
  }
}
