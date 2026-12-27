
import { test } from "node:test";
import assert from "node:assert/strict";
import {sanitize,makeHandler,boundedBody} from "./sanitize.mjs";
const env=k=>({AXIOM_TOKEN:"SECRET_TEST_TOKEN",SUPABASE_URL:"https://example.supabase.co",SUPABASE_ANON_KEY:"ANON",SUPABASE_SERVICE_ROLE_KEY:"SERVICE"}[k]);
const valid={area:"runtime",kind:"exception",platform:"web",support_ref:"a123456789bc",name:"SECRET_NAME",email:"secret@example.com",response:"SECRET_DRAFT",stack:"SECRET_STACK",url:"SECRET_URL",error_code:"SECRET_CODE"};
const req=(events,auth="Bearer "+"x".repeat(40))=>new Request("https://example.supabase.co/functions/v1/operational-logs",{method:"POST",headers:{Authorization:auth,"Content-Type":"application/json"},body:JSON.stringify({events})});
test("allowlist drops arbitrary text and IDs",()=>{
 const out=sanitize("waldorf",valid);
 assert.deepEqual(out,{app:"waldorf",source:"client_reported",area:"runtime",kind:"exception",platform:"web",support_ref:"a123456789bc"});
 assert.equal(sanitize("waldorf",{...valid,area:"raw email"}),null);
 assert.equal(sanitize("vivapantry",{...valid,error_code:"RECEIPT_PARSE_FAILED"}).error_code,"RECEIPT_PARSE_FAILED");
});
test("authenticated delivery sends only sanitized fields and correct dataset",async()=>{
 const calls=[];
 const mock=async(url,options)=>{
   calls.push({url,options});
   if(url.includes("/auth/"))return Response.json({id:"11111111-1111-4111-8111-111111111111",email:"secret@example.com"});
   if(url.includes("/rpc/"))return Response.json(true);
   return Response.json({ingested:1,failed:0});
 };
 for(const app of ["waldorf","vivapantry"]){
   calls.length=0;
   const res=await makeHandler({app,env,request:mock})(req([valid]));
   assert.equal(res.status,200);
   assert.equal(calls.length,3);
   assert.ok(calls[2].url.endsWith(app==="waldorf"?"/waldorf-english":"/vivapantry"));
   assert.ok(!calls[2].options.body.includes("SECRET")&&!calls[2].options.body.includes("11111111")&&!calls[2].options.body.includes("secret@example"));
   assert.equal(calls[2].options.headers.Authorization,"Bearer SECRET_TEST_TOKEN");
 }
});
test("missing token, missing auth, malformed input and quota denial fail safely",async()=>{
 const fail=()=>{throw new Error("unexpected request");};
 assert.equal((await makeHandler({app:"waldorf",env:()=>undefined,request:fail})(req([valid]))).status,503);
 assert.equal((await makeHandler({app:"waldorf",env,request:fail})(req([valid],""))).status,401);
 assert.equal((await makeHandler({app:"waldorf",env,request:fail})(req([{area:"unrecognized",kind:"exception"}]))).status,400);
 const mock=async(url)=>url.includes("/auth/")?Response.json({id:"11111111-1111-4111-8111-111111111111"}):Response.json(false);
 assert.equal((await makeHandler({app:"waldorf",env,request:mock})(req([valid]))).status,429);
 const oversized=new Request("https://example.com",{method:"POST",body:"x".repeat(5000)});
 await assert.rejects(boundedBody(oversized));
});
test("invalid auth, anonymous user, and partial delivery denied",async()=>{
 let res=await makeHandler({app:"waldorf",env,request:async()=>Response.json({}, {status:401})})(req([valid]));
 assert.equal(res.status,401);
 res=await makeHandler({app:"waldorf",env,request:async()=>Response.json({id:"11111111-1111-4111-8111-111111111111",is_anonymous:true})})(req([valid]));
 assert.equal(res.status,401);
 res=await makeHandler({app:"waldorf",env,request:async(url)=>url.includes("/auth/")?Response.json({id:"11111111-1111-4111-8111-111111111111"}):url.includes("/rpc/")?Response.json(true):Response.json({ingested:0,failed:1})})(req([valid]));
 assert.equal(res.status,502);
});
