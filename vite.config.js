import { design } from "./worker/design.js";
import {recordTraffic} from "./worker/traffic.js";
import worker,{ submit } from "./worker/index.js";
import { inspectSite } from "./worker/preview.js";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
export default {
  plugins: [
    {
      name: "local-inquiries",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === "/studio/" || req.url === "/studio")
            req.url = "/studio/index.html";
          next();
        });
        fs.mkdirSync(".local", { recursive: true });
        const db = new DatabaseSync(".local/test.db");
        if (
          !db
            .prepare("SELECT 1 FROM sqlite_master WHERE name='inquiries'")
            .get()
        )
          db.exec(
            fs.readFileSync(
              "drizzle/" +
                fs.readdirSync("drizzle").find((x) => x.endsWith(".sql")),
              "utf8",
            ),
          );
        if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='traffic'").get())
          db.exec(fs.readFileSync("drizzle/0003_traffic.sql","utf8"));
        if(!db.prepare("PRAGMA table_info(traffic)").all().some(x=>x.name==="activity"))
          db.exec(fs.readFileSync("drizzle/0004_visitor_activity.sql","utf8"));
        const localDb={prepare:q=>({bind:(...args)=>({all:()=>({results:db.prepare(q).all(...args)}),first:()=>db.prepare(q).get(...args),run:()=>({meta:db.prepare(q).run(...args)})})})};
        server.middlewares.use("/api/calls",async(req,res)=>{
          const r=await worker.fetch(new Request("http://"+req.headers.host+"/api/calls",{method:req.method,headers:req.headers,...(req.method==="POST"?{body:req,duplex:"half"}:{})}),{DB:localDb});
          res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text())
        })
        for(const endpoint of ["/api/traffic","/api/engagement"])server.middlewares.use(endpoint,async(req,res)=>{
          const r=await recordTraffic(new Request("http://"+req.headers.host+endpoint,{method:req.method,headers:req.headers,...(req.method==="POST"?{body:req,duplex:"half"}:{})}),localDb,"local-only");
          res.writeHead(r.status);res.end();
        });
        server.middlewares.use("/api/design",async(req,res)=>{
          const r=await design(new Request("http://"+req.headers.host+"/api/design",{method:req.method,headers:req.headers,...(req.method==="POST"?{body:req,duplex:"half"}:{})}));
          res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());
        });
        server.middlewares.use("/api/preview",async(req,res)=>{
          let body='';
          for await(const chunk of req) {body+=chunk;if(body.length>600){res.writeHead(413);res.end();return}}
          const r=await inspectSite(new Request("http://"+req.headers.host+"/api/preview",{method:req.method,headers:req.headers,body:req.method==='POST'?body:undefined}))
          res.writeHead(r.status,{"content-type":"application/json"});res.end(await r.text())
        });
        server.middlewares.use("/api/inquiry", async (req, res) => {
          let body = "";
          for await (const chunk of req) body += chunk;
          const r = await submit(
            new Request("http://" + req.headers.host + "/api/inquiry", {
              method: req.method,
              headers: req.headers,
              body: req.method === "POST" ? body : undefined,
            }),
            {
              prepare: (q) => ({
                bind: (...args) => ({
                  run: () => ({ meta: db.prepare(q).run(...args) }),
                }),
              }),
            },
          );
          res.writeHead(r.status, { "Content-Type": "application/json" });
          res.end(await r.text());
        });
      },
    },
  ],
};
