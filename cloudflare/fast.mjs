const bytes=s=>new TextEncoder().encode(s)
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const alg="RSASSA-PKCS1-v1_5"
let cached
async function query(e,c,d){
 d.step="digest"
 const host="iaas.sa-santiago-1.oraclecloud.com",path="/20160918/computeCapacityReports"
 const shape="VM.Standard.A1.Flex"
 const body=JSON.stringify({compartmentId:c.root,availabilityDomain:c.ad,shapeAvailabilities:[{instanceShape:shape,instanceShapeConfig:{ocpus:2,memoryInGBs:12}}]})
 const digest=b64(await crypto.subtle.digest("SHA-256",bytes(body)))
 const date=new Date().toUTCString()
 const headers={"x-date":date,"x-content-sha256":digest,"content-type":"application/json","content-length":String(bytes(body).length)}
 const fields={"(request-target)":"post "+path,host,...headers}
 d.step="key"
 const key=cached??=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(e.PRIVATE_KEY),x=>x.charCodeAt(0)),{name:alg,hash:"SHA-256"},false,["sign"])
 d.step="sign"
 const sig=b64(await crypto.subtle.sign(alg,key,bytes(Object.entries(fields).map(([k,v])=>k+": "+v).join("\n"))))
 headers.authorization='Signature version="1",keyId="'+[c.root,c.user,c.fp].join('/')+'",algorithm="rsa-sha256",headers="'+Object.keys(fields).join(' ')+'",signature="'+sig+'"'
 d.step="fetch"
 delete headers["content-length"]
 const r=await fetch("https://"+host+path,{method:"POST",headers,body:bytes(body),redirect:"manual"})
 if(!r.ok)return "HTTP "+r.status
 d.step="json"
 const a=(await r.json()).shapeAvailabilities?.find(x=>x.instanceShape===shape)
 return ({AVAILABLE:"READY",OUT_OF_HOST_CAPACITY:"WAIT"})[a?.availabilityStatus]||"UNKNOWN"
}
export default {async scheduled(event,e){
 if(!e.CONFIG)return
 const c=JSON.parse(e.CONFIG), now=Date.now(), prev=await e.LOG.get("fast","json")||{}
 if(prev.state!=="ERROR fetch TypeError"&&prev.next>now+5000)return
 const history=await e.LOG.get("hist","json")||[]
 const last=history[0]
 if(["RUNNING","EXISTS","ACCEPTED","STOP","LIMIT","LOCKED"].includes(last?.s))return
 let state
 const d={}
 try{state=await query(e,c,d)}catch(err){state="ERROR "+d.step+" "+err.name+" "+(String(err.message).match(/(network|timeout|failed to fetch|connection|signal|headers|ssl|certificate|invalid|dns|disconnected|internal error)/gi)||[]).join("-")}
 const ok=["READY","WAIT"].includes(state)
 const delay=ok?120000:Math.min(3600000,2*(prev.delay||120000))
 let sent=prev.sent||0
 let link={status:"NO_TOKEN"}
 if(e.DISPATCH){
  const mark=b64(await crypto.subtle.digest("SHA-256",bytes(e.DISPATCH))).slice(0,16)
  link=prev.link?.mark===mark?prev.link:{mark}
  const test=!link.verified
  const launch=state==="READY"&&last?.auto===true&&now-sent>900000
  if((test||launch)&&now>=(link.retry||0)){
   const url="https://api.github.com/repos/manuelfersau-dotcom/fersau-cloud-monitor/actions/workflows/monitor.yml/dispatches"
   const req={ref:"main",inputs:{check_only:test}}
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),15000)
   try{
    const r=await fetch(url,{method:"POST",headers:{"User-Agent":"Fersau","Authorization":"Bearer "+e.DISPATCH,"Content-Type":"application/json"},body:JSON.stringify(req),redirect:"manual",signal:controller.signal})
    link.status=(test?"TEST_":"LAUNCH_")+r.status
    if(r.ok){
     link.verified=true
     link.retry=0
     if(!test)sent=now
    }else link.retry=now+([401,403,404,422].includes(r.status)?3600000:300000)
   }catch{link.status="NETWORK";link.retry=now+900000}
   finally{clearTimeout(timer)}
  }
 }
 const samples=(prev.samples||[]).filter(x=>now-x[0]<86400000)
 // Preserve two-minute Oracle checks, persist stable states every four minutes.
 const day=new Date(now).toISOString().slice(0,10)
 const start=Date.parse(day+"T00:00:00Z")
 const writes=samples.filter(x=>x[0]>=start).length+history.filter(x=>x.t>=start).length+1
 let quota=prev.quota?.day===day?prev.quota:{day,level:0}
 const level=[900,750,500].find(n=>writes>=n)||0
 const notify=level>quota.level&&e.DISPATCH&&now>=(quota.retry||0)
 if(!notify&&ok&&prev.state===state&&now-prev.t<235000&&prev.sent===sent&&JSON.stringify(prev.link)===JSON.stringify(link))return
 if(notify){
   try{
     const r=await fetch("https://api.github.com/repos/manuelfersau-dotcom/fersau-cloud-monitor/actions/workflows/kv-alert.yml/dispatches",{
       method:"POST",headers:{"User-Agent":"Fersau","Authorization":"Bearer "+e.DISPATCH,"Content-Type":"application/json"},
       body:JSON.stringify({ref:"main",inputs:{day,writes:String(writes)}}),redirect:"manual",signal:AbortSignal.timeout(10000)})
     quota=r.ok?{day,level,status:r.status}:{...quota,status:r.status,retry:now+1800000}
   }catch{quota={...quota,status:"NETWORK",retry:now+1800000}}
 }
 samples.push([now,state])
 await e.LOG.put("fast",JSON.stringify({state,t:now,next:now+delay,delay,sent,link,samples,quota,writes}))
}}