import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";
import {dispatchAlert} from "../worker/index.js";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import { generateKeyPairSync, sign } from "node:crypto";
const request = (path, data, origin = "https://nj.example", headers = {}) =>
  new Request("https://nj.example/api/" + path, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: JSON.stringify(data),
  });
const info = {
  name: "QA",
  company: "QA",
  project: "web",
  style: "Minimal",
  timeline: "June",
  notes: "Page",
  budget: "ok",
  email: "demo@example.com",
};
function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../drizzle/0000_lonely_daimon_hellstrom.sql",import.meta.url),"utf8"));
  return {
    db,
    brief: () => JSON.parse(db.prepare("select brief from inquiries").get().brief),
    env: {
      BRIM_ALERT_ACCOUNT:"a".repeat(32), BRIM_ALERT_TO:"owner@example.com", BRIM_ALERT_TOKEN:"test",
      DB: { prepare(sql) {
        const stmt=db.prepare(sql);
        return {bind:(...args)=>({run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args)})};
      }},
    },
  };
}
test("Only a saved request generates a fixed-recipient alert, with a matching reference",async t=>{
  const {env,brief}=fixture();
  const calls=[];
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    calls.push(JSON.parse(options.body));
    return Response.json({success:true,result:{message_id:"id",delivered:[env.BRIM_ALERT_TO]}});
  });
  await worker.fetch(request("inquiry",{...info,fax:"spam"}),env);
  assert.equal(calls.length,0);
  const req=request("inquiry",{...info,notes:"Secret notes",_alert:"sent",to:"other@example.com"});
  const pending=[];
  const result=await worker.fetch(req,env,{waitUntil:p=>pending.push(p)});
  assert.equal(result.status,201);
  const {reference}=await result.json();
  assert.match(reference,/^[A-F0-9]{8}$/);
  await Promise.all([...pending,dispatchAlert(env)]);
  assert.equal(brief()._alert,"delivered");
  assert.equal(calls.length,1);
  assert.equal(calls[0].to,env.BRIM_ALERT_TO);
  assert.ok(calls[0].subject.endsWith(reference));
  assert.doesNotMatch(JSON.stringify(calls),/Secret notes|demo@|other@/);
});
test("Provider outages preserve requests. Retry only rejected attempts, with a cooldown and limit",async t=>{
  const {db,env,brief}=fixture();
  const send=t.mock.method(globalThis,"fetch",async()=>new Response(null,{status:503}));
  const result=await worker.fetch(request("inquiry",info),env);
  assert.equal(result.status,201);
  assert.equal(brief()._alert,"retry");
  assert.equal(brief().notes,info.notes);
  await dispatchAlert(env);
  assert.equal(send.mock.callCount(),1);
  for(let i=0;i<4;i++){
    db.exec("UPDATE inquiries SET brief=json_set(brief,'$._tried',0)");
    await dispatchAlert(env);
  }
  assert.equal(send.mock.callCount(),3);
  assert.equal(brief()._alert,"failed");
});
test("Legacy records never trigger email and a burst leaves further alerts pending",async()=>{
  const {db,env}=fixture();
  const insert=db.prepare("INSERT INTO inquiries VALUES(?,?,?,?)");
  const now=Date.now();
  insert.run("old",now-1000,info.email,JSON.stringify(info));
  for(let i=0;i<16;i++)insert.run(crypto.randomUUID(),now,info.email,
    JSON.stringify({...info,_alert:"pending",_tried:0,_attempt:0}));
  let sent=0;
  const send=async()=>{
    sent++;
    return Response.json({success:true,result:{message_id:"id",delivered:[env.BRIM_ALERT_TO]}});
  };
  await Promise.all(Array.from({length:18},()=>dispatchAlert(env,send)));
  assert.equal(sent,15);
  assert.equal(db.prepare("SELECT count(*) n FROM inquiries WHERE json_extract(brief,'$._alert')='pending'").get().n,1);
  assert.equal(db.prepare("SELECT brief FROM inquiries WHERE id='old'").get().brief,JSON.stringify(info));
});
test("Do not resend after ambiguous delivery, a queued acceptance or a bounce",async()=>{
  for (const status of ["unknown","queued","bounced"]) {
    const {env,brief}=fixture();
    await worker.fetch(request("inquiry",info),{DB:env.DB});
    let sent=0;
    const send=async()=>{
      sent++;
      if(status==="unknown") throw Error("timeout");
      return Response.json({success:true,result:{message_id:"id",
        [status==="queued"?"queued":"permanent_bounces"]:[env.BRIM_ALERT_TO]}});
    };
    await dispatchAlert(env,send);
    await dispatchAlert(env,send);
    assert.equal(sent,1);
    assert.equal(brief()._alert,status);
  }
});
test("Check origin, trap, validation and database limits", async () => {
  const env = {
    DB: {
      prepare: () => ({
        bind: () => ({ run: () => ({ meta: { changes: 0 } }) }),
      }),
    },
  };
  for (const [data, origin, status] of [
    [info, "https://other.example", 403],
    [{ ...info, fax: "bot" }, undefined, 400],
    [{ ...info, email: "" }, undefined, 400],
    [info, undefined, 429],
  ])
    assert.equal(
      (await worker.fetch(request("inquiry", data, origin), env)).status,
      status,
    );
});
test("Deny anonymous and stale requests and accept correctly signed inbox retrieval", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const env = {
    INBOX_VERIFY_KEY: publicKey
      .export({ type: "spki", format: "der" })
      .toString("base64"),
    DB: { prepare: () => ({ all: () => ({ results: [] }) }) },
  };
  for (const [age, status] of [
    [90000, 403],
    [0, 200],
    [-90000, 403],
  ]) {
    const t = String(Date.now() - age);
    const headers = {
      "x-nj-time": t,
      "x-nj-signature": sign(
        null,
        Buffer.from("NJ-inbox/" + t),
        privateKey,
      ).toString("base64"),
    };
    assert.equal(
      (await worker.fetch(request("inbox", {}, undefined, headers), env))
        .status,
      status,
    );
  }
  assert.equal((await worker.fetch(request("inbox", {}), env)).status, 403);
});
