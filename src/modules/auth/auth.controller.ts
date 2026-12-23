import { Controller, Post, Body, UseGuards, HttpCode } from '@nestjs/common'
import { ApiBearerAuth, ApiBody } from '@nestjs/swagger'
import { AuthGuard, Session } from './auth.guard.js'
import { AuthService } from './auth.service.js'
import { credentialsBody } from '../../docs/schema.js'
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}
  @Post('register')
  @ApiBody(credentialsBody)
  register(@Body() body: unknown) {
    return this.auth.register(body)
  }
  @Post('login')
  @HttpCode(200)
  @ApiBody(credentialsBody)
  login(@Body() body: unknown) {
    return this.auth.login(body)
  }
  @Post('logout')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @HttpCode(204)
  logout(@Session('key') key: string) {
    this.auth.logout(key)
  }
}
