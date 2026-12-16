import {createClient, type Client, type InValue, type ResultSet} from '@libsql/client'
import {filesFor} from './storage.js'
import migrations from './schema.json'

function result(r:ResultSet){
  return {results:r.rows,meta:{changes:r.rowsAffected,last_row_id:Number(r.lastInsertRowid??0)}}
}

export function database(client:Client){
  function prepare(query:string){
    return {bind(...args:InValue[]){
      const read=/^\s*SELECT\b/i.test(query)
      const limited=/\bLIMIT\s+\d+\s*$/i.test(query)
      const stmt={sql:query,args}
      return {stmt,
        run:async()=>result(await client.execute(stmt)),
        first:async()=> (await client.execute({sql:query+(limited?'':' LIMIT 1'),args})).rows[0],
        all:async()=>result(await client.execute({sql:query+(read&&!limited?' LIMIT 500':''),args}))
      }
    }}
  }
  return {prepare,async batch(statements:{stmt:{sql:string,args:InValue[]}}[]){
    return (await client.batch(statements.map(s=>s.stmt),'write')).map(result)
  }}
}

export async function initialize(client:Client,secret:string){
  const version=await client.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='cita_schema_v1' LIMIT 1")
  if(!version.rows.length){
    await client.batch([...migrations,"CREATE TABLE IF NOT EXISTS cita_schema_v1(version INTEGER)"],'write')
  }
  const DB=database(client)
  return {DB,ADMIN_SECRET:secret,BUCKET:filesFor(DB)}
}
async function connect(){
  const {TURSO_DATABASE_URL:url,TURSO_AUTH_TOKEN:authToken,ADMIN_SECRET:secret}=process.env
  if(!url||!secret||secret.trim().length<20)throw Error('Missing CITA configuration')
  const local=url.startsWith('file:')&&process.env.NODE_ENV==='development'&&!process.env.VERCEL
  if(!local&&(!url.startsWith('libsql://')||new URL(url).searchParams.has('tls')||!authToken))throw Error('Remote Turso required')
  const client=createClient({url:local?url:url.replace('libsql:', 'https:'),authToken:authToken||undefined,fetch:(input:RequestInfo | URL,init?:RequestInit)=>fetch(input,{...init,cache:'no-store',signal:AbortSignal.timeout(4500)})})
  return initialize(client,secret)
}
let ready:ReturnType<typeof connect>|undefined
export function environment(){
  return ready??=connect().catch(error=>{ready=undefined;throw error})
}
