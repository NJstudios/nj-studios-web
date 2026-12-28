// Private Google Apps Script. Run installBrim once from the owner's account.
// BRIM_KEY is a project property. Only its SHA-256 fingerprint goes to Brim.
function installBrim() {
  const cal = CalendarApp.getDefaultCalendar();
  const owner = cal.getId();
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('OWNER') && props.getProperty('OWNER') !== owner) throw Error('Unexpected calendar');
  props.setProperty('OWNER', owner);
  pollBrim_({poll:true});
  if (!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='syncBrim')) {
    ScriptApp.newTrigger('syncBrim').timeBased().everyMinutes(1).create();
  }
  syncBrim();
  if (!props.getProperty('SELF_TEST')) {
    const start = Date.now()+3600000;
    const event = cal.createEvent('Brim calendar connection test',new Date(start),new Date(start+900000));
    try {
      event.setVisibility(CalendarApp.Visibility.PRIVATE).removeAllReminders().addPopupReminder(10);
      if (!cal.getEventById(event.getId())) throw Error('Calendar test failed');
    } finally {event.deleteEvent();}
    confirmBrim_({email:owner,ref:'TEST',slot:start,state:'test'});
    props.setProperty('SELF_TEST','done');
  }
  console.log('Brim calendar connected. Owner-only test submitted.');
}

function pollBrim_(data) {
  const key = PropertiesService.getScriptProperties().getProperty('BRIM_KEY');
  if (!key) throw Error('Missing Brim key');
  const response=UrlFetchApp.fetch('https://madebybrim.com/api/calendar-sync',{
    method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+key},
    followRedirects:false,muteHttpExceptions:true,payload:JSON.stringify(data)
  });
  if(response.getResponseCode()!==200) throw Error('Brim sync returned '+response.getResponseCode());
  return JSON.parse(response.getContentText());
}

function syncBrim() {
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(1000)) return;
  try {
    const props=PropertiesService.getScriptProperties();
    const jobs=pollBrim_({poll:true}).jobs;
    if (!jobs.length) return;
    const cal=CalendarApp.getDefaultCalendar();
    if(cal.getId()!==props.getProperty('OWNER')) throw Error('Unexpected calendar');
    let failed=0;
    for(const job of jobs) {
      try {processBrim_(job,cal,props);}
      catch(e) {console.warn('Pending call '+job.ref);failed++;}
    }
    // Bound the local deduplication log to the active booking window.
    const records=props.getProperties();
    for(const k of Object.keys(records)) {
      if(k.startsWith('call:') && JSON.parse(records[k]).slot<Date.now()-10*86400000) props.deleteProperty(k);
    }
    if (failed) throw Error('Brim will retry '+failed+' pending item(s).');
  } finally {lock.releaseLock();}
}

function processBrim_(job,cal,props) {
  if (!/^[0-9a-f-]{36}$/.test(job.id)||!Number.isSafeInteger(job.slot)||!['booked','cancelled'].includes(job.state)) throw Error('Unexpected job');
  const k='call:'+job.id;
  const record=JSON.parse(props.getProperty(k)||'{}');
  const save=()=>props.setProperty(k,JSON.stringify(record));
  record.slot=job.slot;
  const start=new Date(job.slot),end=new Date(job.slot+900000);
  const marker='Brim booking '+job.id;
  if(job.state==='booked') {
    if (!record.event) {
      const existing=cal.getEvents(start,end).find(e=>e.getDescription()===marker);
      const event=existing||cal.createEvent('Brim call · '+job.name+' · '+job.ref,start,end,{description:marker,location:job.phone});
      record.event=event.getId();save();
    }
    if(!record.ready) {
      const event=cal.getEventById(record.event);
      if (!event) throw Error('Event unavailable');
      event.setVisibility(CalendarApp.Visibility.PRIVATE).removeAllReminders().addPopupReminder(10);
      record.ready=true;save();
    }
  } else if(record.event&&!record.removed) {
    const event=cal.getEventById(record.event);
    if(event && event.getDescription()===marker) event.deleteEvent();
    record.removed=true;save();
  }
  if(!record[job.state]) {
    if (MailApp.getRemainingDailyQuota()<1) throw Error('Mail quota');
    confirmBrim_(job);
    record[job.state]=true;save();
  }
  pollBrim_({ack:{id:job.id,state:job.state}});
}

function confirmBrim_(job) {
  if(!/^[-a-z0-9_+.%']+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(job.email)) throw Error('Invalid recipient');
  const when=Utilities.formatDate(new Date(job.slot),'America/New_York','EEEE, MMMM d, yyyy · h:mm a z');
  const booked=job.state==='booked',test=job.state==='test';
  const title=test?'Brim is connected':booked?'Your call is confirmed':'Your call is cancelled';
  const detail=test?'Calendar and mail test only. No appointment was reserved.':booked?'Noah will call the number you provided. Bring one thing you want your website to do better.':'Your time has been released. You can choose another time below.';
  const url=booked?'https://madebybrim.com/preview/#cancel='+job.manage:'https://madebybrim.com/preview/';
  const label=booked?'Cancel this appointment':'Choose a time';
  const line=test?'Owner test':when+' · 15 minutes';
  const text=title+'\n\n'+line+'\n\n'+detail+'\n\n'+label+' — '+url+'\n\nNoah Morris · Brim\nnoah@madebybrim.com\nReference '+job.ref;
  const html='<div style="max-width:500px;margin:auto;padding:26px;font:16px/1.5 Arial;color:#222236;background:#f6f5fa;border-radius:18px"><b style="font-size:28px;letter-spacing:-1px">brim</b><h2>'+title+'</h2><p><b>'+line+'</b></p><p>'+detail+'</p><p><a href="'+url+'" style="color:#4e399a">'+label+'</a></p><p style="font-size:13px;color:#625d74">Noah Morris · Brim · Ref '+job.ref+'</p></div>';
  MailApp.sendEmail({to:job.email,subject:'Brim · '+title,body:text,htmlBody:html,name:'Noah at Brim',replyTo:'noah@madebybrim.com'});
}
