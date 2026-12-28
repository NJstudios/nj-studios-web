import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
test('Brim Apps Script keeps the event private, deduplicates mail on failed acknowledgement and removes only its event',()=>{
 const state=new Map(),mails=[]
 let removed=0,created=0,fail=true
 const props={getProperty:k=>state.get(k),setProperty:(k,v)=>state.set(k,v)}
 const event={getId:()=>'private',setVisibility(v){assert.equal(v,"PRIVATE");return this},removeAllReminders(){return this},addPopupReminder(n){assert.equal(n,10)},getDescription:()=>desc,deleteEvent(){removed++}}
 let desc
 const cal={getEvents:()=>[],createEvent:(title,start,end,meta)=>{created++;desc=meta.description;assert.equal(end-start,900000);return event},getEventById:()=>event}
 const ctx=vm.createContext({CalendarApp:{Visibility:{PRIVATE:"PRIVATE"}},Utilities:{formatDate:()=>"12 PM ET"},MailApp:{getRemainingDailyQuota:()=>70,sendEmail:m=>mails.push(m)}})
 vm.runInContext(readFileSync(new URL('../integrations/BrimCalls.gs',import.meta.url),'utf8'),ctx)
 ctx.pollBrim_=()=>{if(fail)throw Error("Lost ack")}
 const j={id:crypto.randomUUID(),ref:"ABC01234",state:"booked",slot:Date.now()+1e8,manage:crypto.randomUUID(),email:"prospect@example.org",phone:"4045550100",name:"Private name"}
 assert.throws(()=>ctx.processBrim_(j,cal,props),/Lost ack/)
 fail=false
 ctx.processBrim_(j,cal,props)
 assert.equal(created,1)
 assert.equal(mails.length,1)
 assert.equal(mails[0].to,j.email)
 assert(mails[0].body.includes(j.manage))
 assert(!mails[0].htmlBody.includes(j.phone))
 assert.equal(mails[0].replyTo,'noah@madebybrim.com')
 j.state="cancelled"
 ctx.processBrim_(j,cal,props)
 ctx.processBrim_(j,cal,props)
 assert.equal(removed,1)
 assert.equal(mails.length,2)
 assert(!mails[1].body.includes(j.manage))
})
