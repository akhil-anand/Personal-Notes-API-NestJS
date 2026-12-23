import { Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { validate, note, patch } from '../../common/utils/validation.js'
import { NotesRepository } from './notes.repository.js'
const page = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().nonnegative().default(0),
})
function found<T>(row: T) {
  if (!row) throw new NotFoundException('Note not found')
  return row
}
@Injectable()
export class NotesService {
  constructor(private repo: NotesRepository) {}
  list(owner: number, query: unknown) {
    const { limit, offset } = validate(page, query)
    return this.repo.list(owner, limit, offset)
  }
  add(owner: number, input: unknown) {
    return this.repo.add(owner, validate(note, input))
  }
  get(owner: number, id: string) {
    return found(this.repo.get(owner, id))
  }
  edit(owner: number, id: string, input: unknown) {
    return found(this.repo.edit(owner, id, validate(patch, input)))
  }
  remove(owner: number, id: string) {
    found(this.repo.remove(owner, id))
  }
}
