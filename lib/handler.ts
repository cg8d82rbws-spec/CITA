import {environment} from './database'
import service from './service.js'

export async function handle(request:Request){
  try{
    const response=await service.fetch(request,await environment())
    response.headers.set('Cache-Control','private, no-store')
    return response
  }catch{
    return Response.json({error:'서비스를 준비 중입니다. 잠시 후 다시 시도해 주세요.'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
}
