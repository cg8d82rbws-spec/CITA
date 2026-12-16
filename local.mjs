import {filesFor} from './storage.js'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_cita.sql','utf8'))
export const env={ADMIN_SECRET:crypto.randomUUID(),DB:{prepare:q=>({bind:(...args)=>{
const stmt=db.prepare(q)
return {all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),run:()=>{const r=stmt.run(...args);return {meta:{...r,last_row_id:r.lastInsertRowid}}}}
}})}}
db.exec(readFileSync('drizzle/0001_photos.sql','utf8'))
db.exec(readFileSync('drizzle/0002_answers.sql','utf8'))
db.exec(readFileSync('drizzle/0003_profiles.sql','utf8'))
db.exec(readFileSync('drizzle/0004_applications.sql','utf8'))
env.DB.batch=async statements=>{
 db.exec('BEGIN')
 try{
  const result=statements.map(s=>s.run())
  db.exec('COMMIT')
  return result
 }catch(err){db.exec('ROLLBACK');throw err}
}
db.exec(readFileSync('drizzle/0005_posters.sql','utf8'))
db.exec(readFileSync('drizzle/0006_discount_units.sql','utf8'))
db.exec(readFileSync('drizzle/0007_business.sql','utf8'))
db.exec(readFileSync('drizzle/0008_files.sql','utf8'))
env.BUCKET=filesFor(env.DB)
