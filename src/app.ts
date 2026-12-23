import 'reflect-metadata'
import { Controller, Get, Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { Store } from './config/database.js'
import type { Settings } from './config/environment.js'
import { AuthController } from './modules/auth/auth.controller.js'
import { AuthGuard } from './modules/auth/auth.guard.js'
import { AuthService } from './modules/auth/auth.service.js'
import { AuthRepository } from './modules/auth/auth.repository.js'
import { NotesController } from './modules/notes/notes.controller.js'
import { NotesService } from './modules/notes/notes.service.js'
import { NotesRepository } from './modules/notes/notes.repository.js'
import { Errors } from './common/errors/filter.js'
import { http } from './common/middleware/http.js'
@Controller()
class Health {
  constructor(private db: Store) {}
  @Get('health') check() {
    this.db.prepare('SELECT id FROM notes LIMIT 1').get()
    return { status: 'ok' }
  }
}
export async function createApp(env: Settings) {
  @Module({
    controllers: [Health, AuthController, NotesController],
    providers: [
      { provide: Store, useValue: new Store(env.DB_PATH) },
      AuthGuard,
      AuthService,
      AuthRepository,
      NotesService,
      NotesRepository,
    ],
  })
  class AppModule {}
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: false,
    abortOnError: false,
  })
  http(app, env)
  app.useBodyParser('json', { limit: '64kb' })
  app.useGlobalFilters(new Errors())
  app.enableShutdownHooks()
  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('Personal Notes').setVersion('1').addBearerAuth().build(),
  )
  SwaggerModule.setup('docs', app, doc, { jsonDocumentUrl: 'openapi.json' })
  return app
}
