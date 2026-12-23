import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
  HttpCode,
} from '@nestjs/common'
import { ApiBearerAuth, ApiBody, ApiQuery } from '@nestjs/swagger'
import { AuthGuard, Session } from '../auth/auth.guard.js'
import { NotesService } from './notes.service.js'
import { createBody, updateBody } from '../../docs/schema.js'
@Controller('notes')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class NotesController {
  constructor(private notes: NotesService) {}
  @Get()
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  list(@Session('owner') owner: number, @Query() query: unknown) {
    return this.notes.list(owner, query)
  }
  @Post()
  @ApiBody(createBody)
  add(@Session('owner') owner: number, @Body() body: unknown) {
    return this.notes.add(owner, body)
  }
  @Get(':id')
  get(@Session('owner') owner: number, @Param('id', ParseUUIDPipe) id: string) {
    return this.notes.get(owner, id)
  }
  @Patch(':id')
  @ApiBody(updateBody)
  edit(
    @Session('owner') owner: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.notes.edit(owner, id, body)
  }
  @Delete(':id')
  @HttpCode(204)
  remove(@Session('owner') owner: number, @Param('id', ParseUUIDPipe) id: string) {
    this.notes.remove(owner, id)
  }
}
