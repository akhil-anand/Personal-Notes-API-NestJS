import { DatabaseSync } from 'node:sqlite'
export class Store extends DatabaseSync {
  constructor(path: string) {
    super(path)
    this.exec(`
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,owner INTEGER NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
 CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,owner INTEGER NOT NULL REFERENCES users(id),title TEXT NOT NULL,content TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS owned ON notes(owner);
 `)
  }
  onModuleDestroy() {
    this.close()
  }
}
