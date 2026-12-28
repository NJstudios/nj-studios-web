import {useState} from 'react'
import {ArrowRight, Check, RotateCcw, Inbox} from "lucide-react"
import "./customerTool.css"

export const tools = {
  quote: {title:"Estimate request", heading:"What do you need?", benefit:"Help people start an estimate without knowing measurements. Get the job type, scope and timing in the first message.", metric:"Completed estimate requests"},
  book: {title:"Appointment finder", heading:"Find a time that fits", benefit:"Let visitors choose a time that fits their service before they call. Flag jobs that need a longer visit.",metric:"Booking requests that turn into visits"},
  budget: {title:"Budget planner", heading:"What fits your budget?", benefit:"Offer a smaller order when the first total is too high. Show the price difference before the customer walks away.",metric:"Orders recovered after a price change"},
  call: {title:"After-hours callback",heading:"When can we call?",benefit:"Give people who reach you after hours a way to leave a specific request and choose a callback window.",metric:"Callbacks that turn into customers"},
  match: {title:"Service finder",heading:"Choose a starting point",benefit:"Help visitors narrow down the options, then give your team a specific question to answer.",metric:"Qualified consultations"},
}
export type Kind=keyof typeof tools
export function suggest(goal:number, text:string):Kind{
  if(goal===1)return "book"
  if(goal===2)return "budget"
  if(goal===3)return "call"
  if(goal===4||goal===5)return "match"
  if(/missed calls?|after.hours|callback/i.test(text))return "call"
  if(/schedule|appointment|bookings?/i.test(text))return "book"
  if(/budget|per person|cart/i.test(text))return "budget"
  return "quote"
}
export function defaultsFor(kind:string, company:string){
 const examples:Record<string,string[]>={
   garden:['Lawn care','Tree work','Garden design'],build:['Repair','Renovation','New construction'],
   detail:['Wash','Wash and wax','Full detail'],shop:['Starter kit','Gift set','Refill'],
   barber:['Haircut','Beard trim','Cut and style'],photo:['Portraits','Events','Headshots'],
   cafe:['Boxed lunch','Buffet','Coffee service'],journal:['Subscription','Partnership','Editorial inquiry']
 }
 if(/plumb/i.test(company))return ['Leak repair','Drain cleaning','Fixture installation']
 if(/paint/i.test(company))return ['Interior','Exterior','Cabinets']
 if(/roof/i.test(company))return ['Inspection','Roof repair','Replacement']
 if(/hvac|heating|cooling|air condition/i.test(company))return ['Maintenance','Repair','Installation']
 if(/paving|asphalt/i.test(company))return ['Paving','Grading','Resurfacing']
 if(/cleaning/i.test(company))return ['Routine clean','Deep clean','Move-out clean']
 return examples[kind]||['Consultation','New project','Ongoing help']
}
type Props={kind:Kind; brand:string; services:string[]; rate:number; minutes:number; city:string; onTry:()=>void}
const usd=(cents:number)=>(cents/100).toLocaleString("en-US",{style:"currency",currency:"USD"})
export function CustomerTool({kind,brand,services,rate,minutes,city,onTry}:Props){
 const [service,setService]=useState(0),[size,setSize]=useState(0),[when,setWhen]=useState(0)
 const [qty,setQty]=useState("12"),[cap,setCap]=useState("200")
 const [owner,open]=useState(false),[tried,setTried]=useState(false)
 const [slot,choose]=useState("")
 const active=services[service]||services[0]||"General inquiry"
 const count=Number(qty),limit=Math.round(Number(cap)*100),price=Math.round(rate*100)
 const valid=kind!=="budget"||!!cap&&limit>0&&limit<=100000000&&Number.isInteger(count)&&count>0&&count<=10000&&price>0
 const fit=Math.floor(limit/price),over=count>fit
 const time=["This week","This month","Flexible"][when]
 const calls=["Before 10 am","Around lunch","After 4 pm"][when]
 const scope=["One area","Several areas","Need help sizing"][size]
 const reason=["Compare pricing","Check availability","Ask an expert"][size]
 const duration=minutes*(size+1)
 const windows=[["Tue · 9 am",60],["Wed · 1 pm",120],["Fri · 10 am",180]].filter(([,n])=>Number(n)>=duration).map(([label])=>String(label))
 const pick=windows.includes(slot)?slot:windows[0]||"Arrange a longer visit"
 const intent={
 quote:scope+" · "+time, book:pick+" · "+duration+" min",call:calls+" · "+reason,
 match:reason+" · "+time, budget:count+" × "+usd(price)+" · "+usd(count*price)+" total"
 }[kind]
 const next={
 quote:size===2?"Arrange a walkthrough to measure the job.":"Ask for a photo and confirm the scope.",
 book:windows.length?"Confirm the time against your calendar.":"Find a longer opening before promising a time.",
 budget:over?"Suggest a smaller package or a custom quantity.":"Check stock, fees and the delivery date.",
 call:"Call during the preferred window and ask about "+active+".",
 match:"Follow up on "+reason.toLowerCase()+" for "+active+"."
 }[kind]
 const reply={
 quote:size===2?"Would you like us to measure the space when we visit?":"Could you send a photo of the area so we can estimate the work?",
 book:windows.length?"Would "+pick+" work if we can hold that slot?":"We’ll need a longer visit. What other days would work?",
 budget:over?"What can we adjust to stay within "+usd(limit)+"?":"When do you need the "+count+" items ready?",
 call:"I can call "+calls.toLowerCase()+". What’s the best number to reach you?",
 match:"What would a good result look like for you?"
 }[kind]
 const choices=(title:string,values:string[],index:number,change:(n:number)=>void)=><div className="trialOptions"><b>{title}</b><div>{values.map((v,i)=><button type="button" key={v} aria-pressed={index===i} onClick={()=>change(i)}>{v}</button>)}</div></div>
 return <section className="toolDemoB" aria-label="Working customer demo">
 <div className="trialBar"><strong>{brand}</strong><span>{owner?"Owner view":"Customer view"}</span></div>
 {owner?<div className="trialBody">
 <div className="trialTag"><Inbox size={17}/> Sample inquiry {city&&" · "+city}</div>
 <h2>{active}</h2>
 <div className="trialNote">{intent}</div>
 <div><b>Next step</b><p>{next}</p></div>
 <div><b>Suggested reply</b><p>Thanks for asking about {active}. {reply}</p></div>
 <button className="trialRun" type="button" onClick={()=>open(false)}><RotateCcw size={16}/> Try another request</button>
 </div>:<div className="trialBody">
 <h2>{tools[kind].heading}</h2>
 {choices(kind==="budget"?"Item":"Service",services,Math.min(service,services.length-1),setService)}
 {kind==="quote"&&choices("Project size",["One area","Several areas","Need help sizing"],size,setSize)}
 {(kind==="match"||kind==="call")&&choices("How can we help?",["Compare pricing","Check availability","Ask an expert"],size,setSize)}
 {kind==="budget"?<>
 <div className="trialPair"><label>Quantity<input type="number" min={1} max={10000} value={qty} onChange={e=>setQty(e.target.value)}/></label><label>Budget ($)<input type="number" min={1} max={1000000} value={cap} onChange={e=>setCap(e.target.value)}/></label></div>
 <div className="trialNote" aria-live="polite">{valid?<>{usd(count*price)} before tax and fees · {usd(Math.abs(limit-count*price))} {over?"over":"under"} budget
 {over&&(fit?<button type="button" onClick={()=>setQty(String(fit))}>Use {fit} for {usd(fit*price)}</button>:<p>Ask about a lower-cost option.</p>)}</>:"Enter a positive budget and a whole quantity."}</div>
 </>:kind==="book"?<>
 {choices("People",["1 person","2 people","3 people"],size,setSize)}
 {windows.length?choices("Sample openings · "+duration+" min",windows,windows.indexOf(pick),i=>choose(windows[i])):<div className="trialNote">Request a longer visit · {duration} minutes</div>}
 </>:kind==="call"?choices("Preferred callback",["Before 10 am","Around lunch","After 4 pm"],when,setWhen):choices("When?",["This week","This month","Flexible"],when,setWhen)}
 <button className="trialRun" type="button" disabled={!valid} onClick={()=>{open(true);if(!tried)onTry();setTried(true)}}>See what you receive <ArrowRight size={18}/></button>
 </div>}
 <div className="trialFoot"><Check size={14}/> Simulation only. No messages, orders or bookings.</div>
 </section>
}
