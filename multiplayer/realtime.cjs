'use strict';
// Transport-neutral realtime core. The test plot is intentionally separate from the full voxel game.
function createRealtime({state,authorize,sessionValid,persist=()=>{},now=Date.now,limits={}}){
 const peers=new Map(),worldPeers=new Map();let tickAt=now(),lastPresence=0;
 const fail=(message)=>{throw new Error(message)};
 const safeSend=(p,msg)=>{try{if(!p.transport.send(msg))disconnect(p,'Connection too slow');}catch(e){disconnect(p,'Connection lost')}};
 function broadcast(wid,msg){for(const p of [...(worldPeers.get(wid)||[])])safeSend(p,msg)}
 function disconnect(p,reason='Disconnected'){
  if(peers.get(p.uid)!==p)return;
  peers.delete(p.uid);const room=worldPeers.get(p.wid);room?.delete(p);if(room&&!room.size)worldPeers.delete(p.wid);
  try{p.transport.close(reason)}catch(e){}
  broadcast(p.wid,{type:'left',id:p.uid});
 }
 function revoke(uid,wid){const p=peers.get(uid);if(p?.wid===wid)disconnect(p,'World access removed')}
 function logout(key){for(const p of [...peers.values()])if(p.sessionKey===key)disconnect(p,'Signed out')}
 function valid(p){try{if(!sessionValid(p.uid,p.sessionKey))return false;authorize(p.uid,p.wid);return true}catch(e){return false}}
 const plot=w=>w.testPlot||(w.testPlot={revision:0,cells:{}});
 const player=p=>({id:p.uid,name:state.users[p.uid].handle,x:p.x,z:p.z,face:p.face});
 function snapshot(p){const w=state.worlds[p.wid],g=plot(w);return {type:'snapshot',worldId:p.wid,seed:w.seed,revision:g.revision,cells:g.cells,players:[...(worldPeers.get(p.wid)||[])].map(player),self:p.uid}}
 function connect({uid,wid,sessionKey,transport}){
  if(!sessionValid(uid,sessionKey))fail('Sign in first');authorize(uid,wid);
  const room=worldPeers.get(wid),existing=peers.get(uid);
  if(limits.online!=null&&(room?.size||0)-(existing?.wid===wid?1:0)>=limits.online)fail('World is currently full');
  if(limits.connections!=null&&peers.size-(existing?1:0)>=limits.connections)fail('Server is currently full');
  if(existing)disconnect(existing,'Joined from another session');
  const p={uid,wid,sessionKey,transport,x:8.5,z:8.5,face:0,dx:0,dz:0,inputAt:0,last:now(),rateAt:now(),rateCount:0,seq:-1};
  peers.set(uid,p);if(!worldPeers.has(wid))worldPeers.set(wid,new Set());worldPeers.get(wid).add(p);
  safeSend(p,snapshot(p));broadcast(wid,{type:'joined',player:player(p)});return p;
 }
 const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
 function receive(p,msg){
  if(peers.get(p.uid)!==p)return;
  if(!valid(p)){disconnect(p,'Access expired or removed');return}
  const t=now();if(t-p.rateAt>=1000){p.rateAt=t;p.rateCount=0}
  if(++p.rateCount>40){disconnect(p,'Message rate exceeded');return}
  p.last=t;if(!msg||typeof msg!=='object'||Array.isArray(msg))return safeSend(p,{type:'error',message:'Invalid message'});
  if(msg.type==='ping')return safeSend(p,{type:'pong'});
  if(msg.type==='resync')return safeSend(p,snapshot(p));
  if(msg.type==='input'){
   if(!Number.isSafeInteger(msg.seq)||msg.seq<=p.seq||!finite(msg.dx)||!finite(msg.dz)||Math.abs(msg.dx)>1||Math.abs(msg.dz)>1)return;
   p.seq=msg.seq;const len=Math.max(1,Math.hypot(msg.dx,msg.dz));p.dx=msg.dx/len;p.dz=msg.dz/len;p.inputAt=t;
   if(Math.hypot(p.dx,p.dz)>.001)p.face=Math.atan2(p.dx,p.dz);return;
  }
  if(msg.type==='edit'){
   // Isolated 16x16 test plot: no gameplay inventory, mining, custom block or potion rules yet.
   const {x,z,block,revision}=msg,g=plot(state.worlds[p.wid]);
   if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||x>=16||z<0||z>=16||![0,1,2,3,4].includes(block)||Math.hypot(x+.5-p.x,z+.5-p.z)>3)return safeSend(p,{type:'error',message:'Invalid or out-of-reach plot edit'});
   if(revision!==g.revision)return safeSend(p,snapshot(p));
   const key=x+','+z,old=g.cells[key]||0;if(old===block)return safeSend(p,{type:'ack',revision:g.revision});
   if(block)g.cells[key]=block;else delete g.cells[key];g.revision++;
   try{persist()}catch(e){g.revision--;if(old)g.cells[key]=old;else delete g.cells[key];return safeSend(p,{type:'error',message:'Save failed; edit was not applied'})}
   broadcast(p.wid,{type:'edit',x,z,block,revision:g.revision,by:p.uid});return;
  }
  safeSend(p,{type:'error',message:'Unknown message type'});
 }
 function tick(){
  const t=now(),dt=Math.max(0,Math.min(.1,(t-tickAt)/1000));tickAt=t;
  for(const p of [...peers.values()]){
   if(!valid(p)||t-p.last>35000){disconnect(p,'Session expired or disconnected');continue}
   if(t-p.inputAt>500)p.dx=p.dz=0;
   p.x=Math.max(.25,Math.min(15.75,p.x+p.dx*4*dt));p.z=Math.max(.25,Math.min(15.75,p.z+p.dz*4*dt));
  }
  if(t-lastPresence>=100){lastPresence=t;for(const [wid,room] of worldPeers)broadcast(wid,{type:'presence',players:[...room].map(player),time:t})}
 }
 return {connect,receive,tick,disconnect,revoke,logout,online:wid=>worldPeers.get(wid)?.size||0};
}
module.exports={createRealtime};
