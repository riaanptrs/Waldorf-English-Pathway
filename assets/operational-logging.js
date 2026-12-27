
/* Operational diagnostics: deliberately limited to fixed metadata; never logs URLs, content or credentials. */
export function createOperationalLogging({ url, key }) {
  const nativeFetch = globalThis.fetch.bind(globalThis);
  let token = null, sent = 0, busy = false, pausedUntil = 0, ref = null;
  function newRef() { return globalThis.crypto?.randomUUID?.().replace(/-/g,'').slice(0,12) || null; }
  function setSession(session) {
    if (!session?.access_token) { token=null; ref=null; sent=0; return; }
    if (!token) { ref=newRef(); sent=0; }
    token=session.access_token;
  }
  const ua=typeof navigator==="undefined"?"":navigator.userAgent;
  const browser=/Edg\//.test(ua)?"edge":/Firefox|FxiOS/.test(ua)?"firefox":/Chrome|CriOS/.test(ua)?"chrome":/Safari/.test(ua)?"safari":"other";
  const platform=/Android/.test(ua)?"android":/iPhone|iPad|iPod/.test(ua)?"ios":"web";
  function grade() {
    const m=globalThis.location?.pathname.match(/grade-([1-9])(?:\.html|\/)/);
    return m ? Number(m[1]) : undefined;
  }
  function emit(area,kind,status,duration_ms) {
    if (!token || busy || sent>=40 || Date.now()<pausedUntil) return;
    busy=true;sent++;
    const abort=new AbortController();
    const timer=setTimeout(()=>abort.abort(),6000);
    void nativeFetch(url+"/functions/v1/operational-logs",{
      method:"POST",headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({events:[{area,kind,status,duration_ms,grade:grade(),platform,browser,support_ref:ref,build:"20261227"}]}),
      signal:abort.signal,keepalive:true
    }).then(response=>{ if(!response.ok)pausedUntil=Date.now()+(response.status===429?3600000:300000); })
      .catch(()=>{pausedUntil=Date.now()+60000;})
      .finally(()=>{clearTimeout(timer);busy=false;});
  }
  function areaFor(input) {
    try {
      const u=new URL(typeof input==="string"||input instanceof URL?input:input.url);
      if (u.origin!==new URL(url).origin) return null;
      if (u.pathname.startsWith("/auth/v1/")) return "auth";
      const path=u.pathname.split("/")[3];
      return ({guardian_profiles:"guardian",learners:"learner",activity_progress:"progress",activity_attempts:"progress",activity_attempt_answers:"answer",objective_responses:"answer",portfolio_entries:"portfolio",activity_session_state:"progress"})[path]||null;
    } catch {return null;}
  }
  async function fetchWithLogging(input,init) {
    const area=areaFor(input), start=performance.now();
    try {
      const response=await nativeFetch(input,init);
      if(area&&!response.ok)emit(area,"request_failed",response.status,Math.round(performance.now()-start));
      else if(area==="auth"&&String(init?.method||"GET").toUpperCase()==="POST")emit(area,"request_succeeded",response.status,Math.round(performance.now()-start));
      return response;
    } catch(error) {
      if(area && error?.name!=="AbortError")emit(area,"request_failed",0,Math.round(performance.now()-start));
      throw error;
    }
  }
  if (typeof window!=="undefined") {
    window.addEventListener("error",event=>{
      const tag=event.target?.tagName;
      if(tag==="VIDEO"||tag==="AUDIO")emit("media","media_resource_failed");
      else if(event instanceof ErrorEvent)emit("runtime","exception");
    },true);
    window.addEventListener("unhandledrejection",()=>emit("runtime","exception"));
  }
  return {setSession,fetch:fetchWithLogging,emit,getSupportReference:()=>ref};
}
