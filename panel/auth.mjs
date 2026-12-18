import {verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server'
import {page,assets} from './assets.mjs'
const rp='fersau-cloud-monitor.fullertonchile.workers.dev', origin='https://'+rp
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self'; worker-src 'self'; manifest-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
const json=(obj,status=200,cookie)=>Response.json(obj,{status,headers:{...headers,...(cookie?{'Set-Cookie':cookie}:{})}})
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)))
const b64=a=>btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const digest=async s=>b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))))
const cookie=(v,age)=>'__Host-fersau='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict'+(age==null?'':'; Max-Age='+age)
const deny=()=>json({},403)
async function handle(req,env){
const p=new URL(req.url).pathname, get=req.method==='GET', post=req.method==='POST'
if(get&&p==='/')return new Response(page,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}})
if(get&&Object.hasOwn(assets,p)){
 const [type,body]=assets[p]
 return new Response(type==='image/png'?bytes(body):body,{headers:{...headers,'Content-Type':type}})
}
const bearer=req.headers.get('Authorization'),ok=k=>!!k&&k.length>=32&&bearer==='Bearer '+k
if(p==='/status'&&post){
 if(!ok(env.WRITE_KEY))return deny()
 const a=await env.LOG.get('hist','json')||[]
 const s=await req.text()
 if(!['WAIT','READY','PENDING','ACCEPTED','RUNNING','EXISTS','STOP','ERROR','LIMIT','LOCKED'].includes(s))return json({},400)
 let tg=req.headers.get('X-Telegram')==='1',auto=req.headers.get('X-Auto')==='1'
 let notify=tg&&(!a[0]?.tg||a[0]?.s!==s||a[0]?.auto!==auto)
 await env.LOG.put('hist',JSON.stringify([{s,t:Date.now(),auto,tg},...a].slice(0,48)))
 return json({notify})
}
const now=Date.now(),db=env.AUTH,sql=(s,...a)=>db.prepare(s).bind(...a)
const sid=(req.headers.get('Cookie')||'').match(/(?:^|; *)__Host-fersau=([\w-]{43})(?:;|$)/)?.[1]
const hash=sid?await digest(sid):null
const session=async()=>hash&&await sql('SELECT s.created,c.ref FROM sessions s JOIN credentials c ON c.id=s.cred WHERE s.id=? AND s.exp>? AND c.active=1',hash,now).first()
if(p==='/status'&&get){
 if(!ok(env.READ_KEY)&&!(await session()))return deny()
 return json(await env.LOG.get('hist','json')||[])
}
if(!post||req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json'||Number(req.headers.get('Content-Length')||0)>32768)return deny()
const body=await req.json()
if(p==='/logout'){
 if(hash)await sql('DELETE FROM sessions WHERE id=?',hash).run()
 return json({},200,cookie('',0))
}
if(p==='/keys'||p==='/revoke'){
 const me=await session()
 if(!me)return deny()
 if(p==='/keys')return json({me:me.ref,keys:(await sql('SELECT ref,created FROM credentials WHERE active=? ORDER BY created DESC',1).all()).results})
 if(now-me.created>300000)return json({},401)
 await db.batch([sql('DELETE FROM sessions WHERE cred=(SELECT id FROM credentials WHERE ref=?)',body.ref),sql('DELETE FROM credentials WHERE ref=? AND active=1',body.ref)])
 return json({self:me.ref===body.ref})
}
if(!['/options','/verify'].includes(p)||!['login','register'].includes(body.kind))return deny()
const reg=body.kind==='register'
if(reg&&!ok(env.READ_KEY))return deny()
if(p==='/options'){
 const challenge=random()
 await db.batch([sql('DELETE FROM challenges WHERE exp<?',now),sql('DELETE FROM sessions WHERE exp<?',now),sql('DELETE FROM credentials WHERE active=0 AND created<?',now-86400000),sql('INSERT INTO challenges VALUES(?,?,?)',challenge,body.kind,now+180000)])
 if(!reg)return json({challenge,rpId:rp,userVerification:'required',timeout:120000})
 return json({challenge,rp:{id:rp,name:'Fersau Cloud'},user:{id:random(),name:'Fersau '+challenge.slice(0,6),displayName:'Fersau Cloud Monitor'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:120000,attestation:'none',authenticatorSelection:{residentKey:'required',requireResidentKey:true,userVerification:'required'}})
}
const response=body.response
if(!await sql('DELETE FROM challenges WHERE id=? AND kind=? AND exp>? RETURNING id',body.challenge,body.kind,now).first())return deny()
const args={response,expectedChallenge:body.challenge,expectedOrigin:origin,expectedRPID:rp,requireUserVerification:true}
if(reg){
 const v=await verifyRegistrationResponse(args)
 if(!v.verified)return deny()
 const {id,publicKey,counter}=v.registrationInfo.credential,ref=crypto.randomUUID().replaceAll('-','').slice(0,16)
 await sql('INSERT INTO credentials(id,pub,counter,ref,created) VALUES(?,?,?,?,?)',id,b64(publicKey),counter,ref,now).run()
 return json({ref})
}
const c=await sql('SELECT * FROM credentials WHERE id=? AND active=1',response.id).first()
if(!c)return json({},401)
const v=await verifyAuthenticationResponse({...args,credential:{id:c.id,publicKey:bytes(c.pub),counter:c.counter}})
if(!v.verified)return deny()
const token=random(),seconds=body.remember===true?2592000:43200
await db.batch([sql('UPDATE credentials SET counter=max(counter,?) WHERE id=?',v.authenticationInfo.newCounter,c.id),sql('INSERT INTO sessions VALUES(?,?,?,?)',await digest(token),c.id,now,now+seconds*1000)])
return json({},200,cookie(token,body.remember===true?seconds:null))
}
export default {async fetch(req,env){try{return await handle(req,env)}catch{return json({},400)}}}
