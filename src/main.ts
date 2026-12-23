import { createApp } from './app.js'
import { config } from './config/environment.js'
const env = config.parse(process.env)
const app = await createApp(env)
await app.listen(env.PORT, env.HOST)
console.log('Personal Notes API listening on port', env.PORT)
