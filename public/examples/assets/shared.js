const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0}).format(n/100)
const field=id=>$('#'+id).value.trim()
const day=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function saveFile(name,content,type='text/plain'){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([content],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function savePhoto(src){const a=document.createElement('a');a.href=src;a.download='design-study.jpg';a.click()}
function openPanel(id){const d=$(id);if(!d.open)d.showModal();d.scrollTop=0}
const leads=[]
let current=null,selected=0
function request(data){
 current=data;$('#summary').textContent=data.summary;openPanel('#request')
}
$('#sample').onclick=()=>{$('#who').value='Alex';$('#email').value='alex@example.com'}
$('#capture').onsubmit=e=>{
 e.preventDefault()
 if(!field('who'))return $('#who').focus()
 const lead={...current,who:field('who'),email:field('email'),note:field('note'),status:'New',time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
 lead.message='Hi '+lead.who+',\n\n'+lead.reply+'\n\n'+document.querySelector('.brand').innerText.replace(/\n/g,' ')
 leads.unshift(lead);selected=0;$('#count').textContent=' · '+leads.length
 $('#request').close();$('#capture').reset()
 $('#receipt').textContent=lead.summary;openPanel('#done')
}
function viewOwner(){
 $('#done').close();$('#empty').hidden=!!leads.length;$('#lead').hidden=!leads.length
 if(leads.length){
 const r=leads[selected]
 $('#pick').replaceChildren(...leads.map((l,i)=>new Option(l.who+' · '+l.time+' · '+l.status,i,false,selected===i)))
 $('#status').value=r.status
 $('#needs').textContent=r.next
 $('#brief').textContent=[r.who+' · '+r.email,r.summary,r.note].filter(Boolean).join('\n')
 $('#thumb').hidden=$('#getImage').hidden=!r.photo
 if(r.photo)$('#thumb').src=r.photo
 $('#answer').value=r.message
 }
 openPanel('#owner')
}
$('#seed').onclick=()=>{
 const type=document.body.className
 const presets={
 paint:['Home · 3–5 rooms · Interior and trim\nStart within a month · Evening call\nColor idea: Tidewater','Arrange an evening walkthrough. Bring color samples.','Could we measure the rooms one evening this week? I can bring samples close to Tidewater.'],
 buffet:['25 guests · Suwanee · 12 pm ET\nBasic buffet · Baked ziti · Green beans\nFood $399.75 + $50 delivery within 55 miles · $449.75 before tax','Check kitchen capacity and confirm mileage.','Could you send the lunch date and delivery address? I’ll check availability and confirm the delivery fee.'],
 detail:['Car · General and SUV · Full detail\nStarting estimate $370–$380 · 5h 30m\nCanton · Water and power available','Reserve enough time for both cars after confirming the address.','Could you send your address and two dates that work? I’ll check my route for a visit long enough for both vehicles.']
 }
 let [summary,next,message]=presets[type]
 leads.push({who:'Alex (sample)',email:'alex@example.com',status:'New',time:'Sample',summary,next,message:'Hi Alex,\n\n'+message})
 $('#count').textContent=' · 1';viewOwner()
}
$('#pick').onchange=()=>{selected=Number($('#pick').value);viewOwner()}
$('#status').onchange=()=>{leads[selected].status=field('status');viewOwner()}
$('#answer').oninput=()=>leads[selected].message=$('#answer').value
$('#getImage').onclick=()=>savePhoto(leads[selected].photo)
$('#export').onclick=()=>saveFile('customer-request.txt',$('#brief').textContent+'\n\n'+field('status')+' · '+$('#needs').textContent+'\n\n'+field('answer'))
$('#save').onclick=()=>saveFile('my-plan.txt',$('#receipt').textContent)
$('#erase').onclick=()=>{leads.splice(selected,1);selected=0;$('#count').textContent=leads.length?' · '+leads.length:'';viewOwner()}
$('#desk').onclick=$('#showOwner').onclick=viewOwner
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
