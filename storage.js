// The app already sends JPEGs as base64. Keep each row under D1's row limit.
// Never allow a public request to select a private object key.
import { Buffer } from 'node:buffer'
export function filesFor(db){
 return {
  async put(key,base64){
   const rows=[]
   for(let i=0;i<base64.length;i+=512000){
    rows.push(db.prepare('INSERT INTO file_chunks(object_key,part,payload) VALUES(?,?,?)').bind(key,rows.length,base64.slice(i,i+512000)))
   }
   await db.batch(rows)
  },
  async get(key){
   const {results}=await db.prepare('SELECT payload FROM file_chunks WHERE object_key=? ORDER BY part').bind(key).all()
   return results.length?{body:Buffer.from(results.map(r=>r.payload).join(''),'base64')}:null
  },
  async delete(keys){
   if(keys.length)await db.prepare('DELETE FROM file_chunks WHERE object_key IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys)).run()
  }
 }
}
