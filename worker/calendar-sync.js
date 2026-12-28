// Only the private Brim Apps Script can claim or acknowledge call work.
// Hosting stores a fingerprint. The key itself stays in Google Script Properties.
export async function calendarSync(req,env){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}})
 const auth=req.headers.get("authorization")||""
 if(req.method!=="POST"||!env.BRIM_CALENDAR_HASH||!/^Bearer [a-f0-9-]{72}$/.test(auth))return reply({},403)
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(auth.slice(7)))
 const fingerprint=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")
 if(fingerprint!==env.BRIM_CALENDAR_HASH)return reply({},403)
 const body=await req.json().catch(()=>null)
 if(!body||typeof body!=="object")return reply({},400)
 const db=env.DB
 if(body.ack){
   const {id,state}=body.ack
   if(!/^[0-9a-f-]{36}$/.test(id)||!["booked","cancelled"].includes(state))return reply({},400)
   // A cancellation during delivery must remain pending.
   const expected=state==="booked"?"$._call":"$._cancelled"
   await db.prepare("UPDATE inquiries SET brief=json_set(brief,'$._google',?,'$._googleAt',?) WHERE id=? AND json_extract(brief,?) IS NOT NULL").bind(state,Date.now(),id,expected).run()
   return reply({ok:true})
 }
 if(body.poll!==true)return reply({},400)
 const now=Date.now()
 const batch=await db.prepare("SELECT id,email,brief FROM inquiries WHERE (json_extract(brief,'$._call')>? AND coalesce(json_extract(brief,'$._google'),'')!='booked') OR (json_extract(brief,'$._cancelled')>? AND json_extract(brief,'$._slot') IS NOT NULL AND coalesce(json_extract(brief,'$._google'),'')!='cancelled') ORDER BY received LIMIT 30").bind(now,now-7*86400000).all()
 const jobs=batch.results.map(row=>{
  const b=JSON.parse(row.brief)
  return {id:row.id,ref:row.id.slice(0,8).toUpperCase(),state:b._call?"booked":"cancelled",slot:b._call||b._slot,email:row.email,name:b.name,phone:b.phone,manage:b._manage}
 })
 return reply({jobs})
}
