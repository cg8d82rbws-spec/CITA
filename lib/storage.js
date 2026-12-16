import {Buffer} from 'node:buffer'

// The form and its images share one write transaction. An ignored registration
// (e.g. a seat taken concurrently) must not leave unreferenced private photos.
export function filesFor(db){
 return {
  parts(key,base64,code){
   const rows=[]
   const condition=code?' WHERE EXISTS(SELECT 1 FROM people WHERE code=? LIMIT 1)':''
   const insert=db.prepare('INSERT INTO file_chunks(object_key,part,payload) SELECT ?,?,?'+condition+' LIMIT 1')
   for(let i=0;i<base64.length;i+=512000){
    rows.push(insert.bind(key,rows.length,base64.slice(i,i+512000),...(code?[code]:[])))
   }
   return rows
  },
  async get(key){
   const {results}=await db.prepare('SELECT payload FROM file_chunks WHERE object_key=? ORDER BY part LIMIT 8').bind(key).all()
   return results.length?{body:Buffer.from(results.map(r=>r.payload).join(''),'base64')}:null
  },
  remove(keys){
   return db.prepare('DELETE FROM file_chunks WHERE object_key IN (SELECT value FROM json_each(?) LIMIT 1500)').bind(JSON.stringify(keys))
  }
 }
}
