import {createClient} from '@libsql/client'
import {initialize} from './lib/database.ts'
export const env=await initialize(createClient({url:'file::memory:'}),crypto.randomUUID())
