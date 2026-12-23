import { Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { Store } from '../../config/database.js'
import type { NoteInput } from '../../common/utils/validation.js'
@Injectable()
export class NotesRepository {
  constructor(private db: Store) {}
  list(owner: number, limit: number, offset: number) {
    return this.db
      .prepare(
        'SELECT id,title,content FROM notes WHERE owner=? ORDER BY rowid DESC LIMIT ? OFFSET ?',
      )
      .all(owner, limit, offset)
  }
  add(owner: number, { title, content }: NoteInput) {
    return this.db
      .prepare('INSERT INTO notes VALUES(?,?,?,?) RETURNING id,title,content')
      .get(randomUUID(), owner, title, content)
  }
  get(owner: number, id: string) {
    return this.db
      .prepare('SELECT id,title,content FROM notes WHERE owner=? AND id=?')
      .get(owner, id)
  }
  edit(owner: number, id: string, input: Partial<NoteInput>) {
    return this.db
      .prepare(
        'UPDATE notes SET title=coalesce(?,title),content=coalesce(?,content) WHERE owner=? AND id=? RETURNING id,title,content',
      )
      .get(input.title ?? null, input.content ?? null, owner, id)
  }
  remove(owner: number, id: string) {
    return this.db.prepare('DELETE FROM notes WHERE owner=? AND id=?').run(owner, id).changes
  }
}
