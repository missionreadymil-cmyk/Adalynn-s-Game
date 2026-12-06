'use strict';
// Development lobby server. Run from repository root: node multiplayer/server.cjs
// Production requires HTTPS, durable backups, operational rate limiting and security review.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createAccess}=require('./access.cjs');
const db=path.resolve(process.env.WQ_DATA||path.join(__dirname,'data','worlds.json'));
fs.mkdirSync(path.dirname(db),{recursive:true});
const id=()=>crypto.randomBytes(18).toString('hex'),hash=v=>crypto.createHash('sha256').update(v).digest('hex');
let state={users:{},worlds:{},sessions:{}};
if(fs.existsSync(db))state=JSON.parse(fs.readFileSync(db,'utf8'));
function persist(){const tmp=db+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state),{mode:0o600});fs.renameSync(tmp,db)}
const access=createAccess({state,id,persist});
const secure=process.env.WQ_HTTPS==='1',origin=process.env.WQ_ORIGIN||'http://localhost:8080';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
const handleOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{3,24}$/.test(v);
const passOK=v=>typeof v==='string'&&v.length>=12&&v.length<=128;
const rate=new Map();
function limit(req,key,n,ms){const k=(req.socket.remoteAddress||'')+':'+key,t=Date.now();let r=rate.get(k);if(!r||r.end<t){r={count:0,end:t+ms};rate.set(k,r)}if(++r.count>n)fail(429,'Too many requests. Try again later.');if(rate.size>10000)for(const [k,v] of rate)if(v.end<t)rate.delete(k)}
function cookie(req){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('wq_session='))?.slice(11)||''}
function session(req){const k=hash(cookie(req)),v=state.sessions[k];if(!v||v.expires<Date.now()||!state.users[v.uid])fail(401,'Sign in first.');return {uid:v.uid,key:k}}
function startSession(res,uid){for(const [k,v] of Object.entries(state.sessions))if(v.expires<Date.now())delete state.sessions[k];const token=id()+id();state.sessions[hash(token)]={uid,expires:Date.now()+7*86400000};persist();res.setHeader('Set-Cookie','wq_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800'+(secure?'; Secure':''))}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
async function body(req){if(!String(req.headers['content-type']||'').startsWith('application/json'))fail(415,'JSON required.');let b='',n=0;for await(const c of req){n+=c.length;if(n>16384)fail(413,'Request too large.');b+=c}try{const v=JSON.parse(b);if(!v||typeof v!=='object'||Array.isArray(v))fail(400,'Object required.');return v}catch(e){fail(400,'Invalid JSON.')}}
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,origin),p=url.pathname;
  if(req.method==='GET'&&(p==='/'||p==='/lobby')){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});
   return res.end(fs.readFileSync(path.join(__dirname,'lobby.html')));
  }
  if(!p.startsWith('/api/'))return json(res,404,{error:'Not found'});
  limit(req,'api',120,60000);
  if(req.method==='POST'&&req.headers.origin!==origin)fail(403,'Invalid request origin.');
  if(p==='/api/register'&&req.method==='POST'){
   limit(req,'auth',8,60000);const b=await body(req);
   if(!handleOK(b.handle)||!passOK(b.password))fail(400,'Account name: 3–24 letters, numbers, underscores or hyphens. Password: 12–128 characters.');
   if(Object.values(state.users).some(u=>u.handle.toLowerCase()===b.handle.toLowerCase()))fail(409,'Account name unavailable.');
   const uid=id(),salt=id(),password=crypto.scryptSync(b.password,salt,64).toString('hex');state.users[uid]={id:uid,handle:b.handle,salt,password};startSession(res,uid);return json(res,201,{handle:b.handle});
  }
  if(p==='/api/login'&&req.method==='POST'){
   limit(req,'auth',8,60000);const b=await body(req);
   if(!handleOK(b.handle)||!passOK(b.password))fail(401,'Invalid account or password.');
   const u=Object.values(state.users).find(u=>u.handle.toLowerCase()===b.handle.toLowerCase());
   const candidate=crypto.scryptSync(b.password,u?.salt||'wonderquest-invalid',64);
   if(!u||!crypto.timingSafeEqual(candidate,Buffer.from(u.password,'hex')))fail(401,'Invalid account or password.');
   startSession(res,u.id);return json(res,200,{handle:u.handle});
  }
  const {uid,key}=session(req);
  if(req.method==='GET'&&p==='/api/me')return json(res,200,{handle:state.users[uid].handle,worlds:access.list(uid),invitations:access.pending(uid)});
  if(req.method!=='POST')fail(404,'Not found.');
  const b=await body(req);
  if(p==='/api/logout'){delete state.sessions[key];persist();res.setHeader('Set-Cookie','wq_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+(secure?'; Secure':''));return json(res,200,{ok:true})}
  if(p==='/api/world/create')return json(res,201,access.create(uid,b.name));
  const routes={rename:()=>access.rename(uid,b.worldId,b.name),alias:()=>access.alias(uid,b.worldId,b.name),roster:()=>access.roster(uid,b.worldId),invitations:()=>access.invitations(uid,b.worldId),invite:()=>access.invite(uid,b.worldId,b.handle),accept:()=>access.accept(uid,b.worldId,b.token),revokeInvite:()=>access.revokeInvite(uid,b.worldId,b.targetId),remove:()=>access.remove(uid,b.worldId,b.targetId),role:()=>access.role(uid,b.worldId,b.targetId,b.role),leave:()=>access.leave(uid,b.worldId),authorize:()=>access.authorize(uid,b.worldId)};
  const action=p.slice('/api/world/'.length);
  if(p.startsWith('/api/world/')&&Object.hasOwn(routes,action))return json(res,200,routes[action]());
  fail(404,'Not found.');
 }catch(e){if(!e.status)console.error(e);if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Server error.'});else res.end()}
});
server.listen(Number(process.env.PORT||8080),process.env.WQ_BIND||'127.0.0.1',()=>console.log('Wonderquest multiplayer lobby: '+origin));
