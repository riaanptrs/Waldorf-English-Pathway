
const categories = {"waldorf":["auth","guardian","learner","progress","answer","portfolio","lesson","media","runtime","other"],"vivapantry":["auth","onboarding","profile","meal_plan","scan","pantry","shopping","billing","network","runtime","other"]};
const allowedCodes = new Set(["AUTH_BOOTSTRAP_FAILED","AUTH_SIGN_IN_FAILED","USER_PROFILE_LOAD_FAILED","USER_PREFERENCES_LOAD_FAILED","USER_PREFERENCES_SAVE_FAILED","HOUSEHOLD_LOAD_FAILED","ENTITLEMENT_CHECK_FAILED","RECEIPT_UPLOAD_FAILED","RECEIPT_PARSE_FAILED","RECEIPT_PARSE_EMPTY","RECEIPT_ITEM_MATCH_FAILED","PRICE_TRACKER_WRITE_FAILED","PANTRY_UPDATE_FAILED","MEAL_PLAN_GENERATION_FAILED","MEAL_PLAN_SAVE_FAILED","GROCERY_LIST_GENERATION_FAILED","SUBSCRIPTION_RESTORE_FAILED","SUBSCRIPTION_PURCHASE_FAILED","USAGE_COUNTER_INCREMENT_FAILED","EXTERNAL_STORAGE_CONNECTION_FAILED","EDGE_FUNCTION_REQUEST_FAILED","DIAGNOSTICS_EXPORT_FAILED","UNKNOWN_APP_ERROR"]);
const kinds = new Set(["request_failed","request_succeeded","exception","warning","media_resource_failed"]);
const platforms = new Set(["android","ios","web","other"]);
const browsers = new Set(["chrome","safari","firefox","edge","other"]);
export function sanitize(app, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  if (!categories[app]?.includes(input.area) || !kinds.has(input.kind)) return null;
  const out = { app, source: "client_reported", area: input.area, kind: input.kind };
  if (platforms.has(input.platform)) out.platform = input.platform;
  if (app === "waldorf" && browsers.has(input.browser)) out.browser = input.browser;
  if (app === "waldorf" && Number.isInteger(input.grade) && input.grade >= 1 && input.grade <= 9) out.grade = input.grade;
  if (Number.isInteger(input.status) && (input.status === 0 || (input.status >= 100 && input.status <= 599))) out.status = input.status;
  if (Number.isFinite(input.duration_ms) && input.duration_ms >= 0 && input.duration_ms <= 120000) out.duration_ms = Math.round(input.duration_ms);
  if (app === "vivapantry" && allowedCodes.has(input.error_code)) out.error_code = input.error_code;
  if (typeof input.version === "string" && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(input.version)) out.version = input.version;
  if (typeof input.build === "string" && /^\d{1,8}$/.test(input.build)) out.build = input.build;
  if (typeof input.support_ref === "string" && /^[0-9a-f]{12}$/.test(input.support_ref)) out.support_ref = input.support_ref;
  return out;
}
export async function boundedBody(req, limit=4096) {
  const length = req.headers.get("content-length");
  if (length && Number(length) > limit) throw new Error("too_large");
  const reader = req.body?.getReader();
  if (!reader) throw new Error("invalid_body");
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let size=0, raw="";
  try {
    while(true) {
      const {done,value}=await reader.read(); if(done) break;
      size+=value.byteLength; if(size>limit){await reader.cancel();throw new Error("too_large");}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    return JSON.parse(raw);
  } finally { reader.releaseLock(); }
}
const endpoints = new Set(["https://api.axiom.co","https://us-east-1.aws.edge.axiom.co","https://eu-central-1.aws.edge.axiom.co"]);
export function makeHandler({app,env,request=fetch}) {
  const dataset = app==="waldorf" ? "waldorf-english" : "vivapantry";
  const allowedOrigin = app==="waldorf" ? "https://riaanptrs.github.io" : "https://vivapantry.com";
  return async req=>{
    const origin=req.headers.get("origin");
    const cors=origin===allowedOrigin ? {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"} : {};
    const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...cors}});
    if(origin && origin!==allowedOrigin) return reply(403,{ok:false});
    if(req.method==="OPTIONS") return reply(200,{ok:true});
    if(req.method!=="POST")return reply(405,{ok:false});
    const auth=req.headers.get("authorization")||"";
    if(!/^Bearer [A-Za-z0-9_.-]{20,4096}$/.test(auth))return reply(401,{ok:false});
    const token=env("AXIOM_TOKEN"), host=env("AXIOM_INGEST_HOST")||"https://api.axiom.co";
    if(!token||!endpoints.has(host))return reply(503,{ok:false,code:"not_configured"});
    const url=env("SUPABASE_URL"), anon=env("SUPABASE_ANON_KEY"), service=env("SUPABASE_SERVICE_ROLE_KEY");
    if(!url||!anon||!service)return reply(503,{ok:false});
    try {
      let raw;
      try{raw=await boundedBody(req);}catch{return reply(400,{ok:false});}
      const events=Array.isArray(raw?.events)?raw.events:null;
      if(!events||events.length<1||events.length>5)return reply(400,{ok:false});
      const clean=events.map(e=>sanitize(app,e));
      if(clean.some(e=>e===null))return reply(400,{ok:false});
      const u=await request(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:auth},signal:AbortSignal.timeout(4000)});
      if(!u.ok)return reply(401,{ok:false});
      const user=await u.json();
      if(user.is_anonymous===true||typeof user.id!=="string"||!/^[0-9a-f-]{36}$/i.test(user.id))return reply(401,{ok:false});
      const budget=await request(url+"/rest/v1/rpc/reserve_operational_log_quota",{method:"POST",headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"},body:JSON.stringify({p_user_id:user.id,p_count:clean.length}),signal:AbortSignal.timeout(4000)});
      if(!budget.ok)return reply(503,{ok:false});
      if(await budget.json()!==true)return reply(429,{ok:false});
      const delivery=await request(host+"/v1/ingest/"+dataset,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(clean.map(e=>({...e,timestamp:new Date().toISOString()}))),signal:AbortSignal.timeout(5000)});
      if(!delivery.ok)return reply(502,{ok:false});
      const result=await delivery.json().catch(()=>null);
      if(!result || result.failed!==0 || result.ingested!==clean.length)return reply(502,{ok:false});
      return reply(200,{ok:true});
    } catch { return reply(503,{ok:false}); }
  };
}
