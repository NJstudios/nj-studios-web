import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base=process.env.BASE||"http://127.0.0.1:4197";
const browser=await chromium.launch({channel:"chrome"});
try{
 fs.mkdirSync(".local",{recursive:true});
 const p=await browser.newPage({viewport:{width:1366,height:820},reducedMotion:"reduce"});
 p.setDefaultTimeout(8000);
 let request;
 await p.route("**/api/inquiry",r=>{request=r.request().postDataJSON();return r.fulfill({status:201,json:{reference:"TEST-LAB"}})});
 await p.route("**/api/traffic",r=>r.fulfill({status:204}));
 const click=name=>p.getByRole("button",{name,exact:true}).click();
 const check=async(name)=>{
   await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(650);
   await p.screenshot({path:".local/customer-"+name+".jpg",fullPage:true});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 };
 await p.goto(base+"/");
 await check("home");assert.equal(await p.locator(".demoCard").count(),3);
 await p.getByRole("link",{name:"Compare my business" }).click();
  await p.getByRole("link",{name:"Open the design editor"}).click();
 await p.locator("[name=company]").fill("Luna Painting");
 await click("Build my preview");await click("Get more quote requests");
 await click("Exterior");await click("Need help sizing");await check("estimate");
 await click("See what you receive");assert.match(await p.innerText(".trialBody"),/walkthrough/);
 assert.equal(await p.locator('.toolDemoB').evaluate(el=>getComputedStyle(el).display),'block');await check("owner");await click("Try another request");
 const choose=async name=>p.locator('select[aria-label="Customer tool"]').selectOption(name);
 await choose("call");await click("After 4 pm");await click("See what you receive");assert.match(await p.innerText(".trialBody"),/After 4 pm/);
 await choose("match");await click("Check availability");await click("See what you receive");assert.match(await p.innerText(".trialBody"),/Check availability/);
 await choose("book");await click("3 people");assert.equal(await p.locator(".trialOptions").last().locator("button").count(),1);
 await p.setViewportSize({width:375,height:810});await check("phone");
 await choose("budget");await p.getByLabel(/Your services/).fill("Samples, Brushes");
 await click("Use 11 for $198.00");await click("See what you receive");
 assert.match(await p.innerText(".trialBody"),/198.00/);
 await click("Review my project");
 await p.locator("[name=email]").fill("test@example.com");await click("Request my proposal");
 await p.getByText("Reference TEST-LAB").waitFor();
 assert.match(request.notes,/Budget planner · Samples, Brushes/);
 assert(!request.notes.includes("198.00"));
 await p.goto(base+"/");await check("phone-home")
}finally{await browser.close()}
