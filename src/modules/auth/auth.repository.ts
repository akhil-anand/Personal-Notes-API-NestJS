import { Injectable } from '@nestjs/common'
import { Store } from '../../config/database.js'
@Injectable()
export class AuthRepository {
  constructor(private db: Store) {}
  register(email: string, password: string) {
    return this.db
      .prepare(
        'INSERT INTO users(email,password) VALUES(?,?) ON CONFLICT(email) DO NOTHING RETURNING id',
      )
      .get(email, password)
  }
  user(email: string) {
    return this.db.prepare('SELECT id,password FROM users WHERE email=?').get(email) as
      { id: number; password: string } | undefined
  }
  save(digest: string, owner: number, expires: number) {
    this.db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    this.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest, owner, expires)
  }
  owner(digest: string) {
    return this.db
      .prepare('SELECT owner FROM sessions WHERE digest=? AND expires>?')
      .get(digest, Date.now())?.owner as number | undefined
  }
  revoke(digest: string) {
    this.db.prepare('DELETE FROM sessions WHERE digest=?').run(digest)
  }
}
