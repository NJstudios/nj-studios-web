const answer=(status,msg)=>Response.json({msg},{status,headers:{"Cache-Control":"no-store"}})
export async function submit(req,db){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get("content-type")!=="application/json")return answer(403,'Use the project form.')
 try{
 if(+req.headers.get('content-length')>12000)return answer(413,'Please shorten your message.')
 const data=await req.json().catch(()=>null)
 if(!data||typeof data!=='object'||data.fax||JSON.stringify(data).length>6000||Object.values(data).some(v=>typeof v!=='string'||v.length>1800)||['email','name','company','project','timeline','style','budget','notes'].some(k=>!data[k]?.trim())||!/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email)||data.email.length>254||(data.website&&!/^https?:\/\//i.test(data.website)))return answer(400,'Check your contact information and project details.')
 const email=data.email.trim().toLowerCase(),t=Date.now()
 const result=await db.prepare('INSERT INTO inquiries (id,received,email,brief) SELECT ?,?,?,? WHERE (SELECT count(*) FROM inquiries WHERE received>? AND email=?)<3 AND (SELECT count(*) FROM inquiries WHERE received>?)<40').bind(crypto.randomUUID(),t,email,JSON.stringify(data),t-3600000,email,t-60000).run()
 return result.meta.changes?answer(201,'Your brief is in. Noah will reply by email.'):answer(429,'Too many requests. Please try again later.')
 }catch{return answer(503,'We couldn’t save your brief. Please retry later.')}
}
export default {async fetch(req,env){
 let u=new URL(req.url)
 if(u.pathname==='/api/inquiry')return submit(req,env.DB)
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405})
 if(env.ASSETS){let r=await env.ASSETS.fetch(req);if(r.status!==404)return r}
 return new Response('Not found',{status:404})
}}
