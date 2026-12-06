'use strict';
// Server-owned access model. No client-provided owner/member role is trusted.
function createAccess({state, id, now=()=>Date.now(), persist=()=>{},limits={},onRevoke=()=>{}}) {
 const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
 const label=(v)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>60||/[\x00-\x1f\x7f]/.test(v))fail(400,'Use a name of 1–60 characters.');return v.trim()};
 const user=(uid)=>{const u=Object.hasOwn(state.users,uid)?state.users[uid]:null;if(!u)fail(401,'Sign in first.');return u};
 const world=(wid)=>{const w=typeof wid==='string'&&Object.hasOwn(state.worlds,wid)?state.worlds[wid]:null;if(!w)fail(404,'World not found.');return w};
 const member=(uid,wid)=>{user(uid);const w=world(wid),m=Object.hasOwn(w.members,uid)?w.members[uid]:null;if(!m)fail(403,'You do not have access to this world.');return [w,m]};
 const owner=(uid,wid)=>{const [w,m]=member(uid,wid);if(m.role!=='owner')fail(403,'Only the owner can do that.');return w};
 const manager=(uid,wid)=>{const [w,m]=member(uid,wid);if(m.role!=='owner'&&m.role!=='admin')fail(403,'Only the owner or a trusted admin can do that.');return w};
 const view=(uid,w)=>({id:w.id,name:w.name,alias:w.members[uid].alias||w.name,owner:state.users[w.ownerId].handle,role:w.members[uid].role,seed:w.seed,created:w.created,private:true});
 function list(uid){user(uid);return Object.values(state.worlds).filter(w=>w.members[uid]).map(w=>view(uid,w)).sort((a,b)=>a.alias.localeCompare(b.alias))}
 function create(uid,name){user(uid);if(limits.worlds!=null&&Object.values(state.worlds).filter(w=>w.ownerId===uid).length>=limits.worlds)fail(409,'World limit reached.');const wid=id(),w={id:wid,name:label(name),ownerId:uid,seed:1+Math.floor(Math.random()*999999999),created:now(),members:{[uid]:{role:'owner',alias:''}},invites:{}};state.worlds[wid]=w;persist();return view(uid,w)}
 function rename(uid,wid,name){const w=owner(uid,wid);w.name=label(name);persist();return view(uid,w)}
 function alias(uid,wid,name){const [w,m]=member(uid,wid);m.alias=name===''?'':label(name);persist();return view(uid,w)}
 function roster(uid,wid){const w=manager(uid,wid);return Object.entries(w.members).map(([id,m])=>({id,handle:state.users[id].handle,role:m.role}))}
 function invite(uid,wid,handle){const w=manager(uid,wid);if(typeof handle!=='string')fail(400,'Enter the recipient account name.');const target=Object.values(state.users).find(u=>u.handle.toLowerCase()===handle.trim().toLowerCase());if(!target)fail(404,'Account not found.');if(w.members[target.id])fail(409,'That player is already a member.');if(limits.members!=null&&Object.keys(w.members).length>=limits.members)fail(409,'World membership limit reached.');
  for(const [k,v] of Object.entries(w.invites))if(v.expires<=now()||v.target===target.id)delete w.invites[k];
  if(limits.pendingInvites!=null&&Object.keys(w.invites).length>=limits.pendingInvites)fail(409,'Too many pending invitations.');
  const token=id()+id();w.invites[token]={target:target.id,by:uid,expires:now()+7*86400000};persist();return {expires:w.invites[token].expires}}
 function pending(uid){user(uid);return Object.values(state.worlds).flatMap(w=>Object.entries(w.invites).filter(([k,v])=>v.target===uid&&v.expires>now()).map(([token,v])=>({token,worldId:w.id,name:w.name,owner:state.users[w.ownerId].handle,expires:v.expires})))}
 function accept(uid,wid,token){user(uid);const w=world(wid),v=typeof token==='string'&&Object.hasOwn(w.invites,token)?w.invites[token]:null;if(!v||v.target!==uid||v.expires<=now())fail(403,'Invitation is invalid or expired.');if(!w.members[v.by]||!['owner','admin'].includes(w.members[v.by].role))fail(403,'Invitation is no longer valid.');if(limits.members!=null&&Object.keys(w.members).length>=limits.members)fail(409,'World membership limit reached.');if(!w.members[uid])w.members[uid]={role:'member',alias:''};delete w.invites[token];persist();return view(uid,w)}
 function revokeInvite(uid,wid,targetId){const w=manager(uid,wid);for(const [k,v] of Object.entries(w.invites))if(v.target===targetId)delete w.invites[k];persist();return {ok:true}}
 function invitations(uid,wid){const w=manager(uid,wid);return Object.values(w.invites).filter(v=>v.expires>now()).map(v=>({id:v.target,handle:state.users[v.target].handle,expires:v.expires}))}
 function remove(uid,wid,targetId){const w=manager(uid,wid),target=typeof targetId==='string'&&Object.hasOwn(w.members,targetId)?w.members[targetId]:null;if(!target)fail(404,'Member not found.');if(target.role==='owner'||(w.members[uid].role==='admin'&&target.role==='admin'))fail(403,'You cannot remove this player.');delete w.members[targetId];for(const [k,v] of Object.entries(w.invites))if(v.target===targetId||v.by===targetId)delete w.invites[k];persist();onRevoke(targetId,wid);return {ok:true}}
 function role(uid,wid,targetId,next){const w=owner(uid,wid),m=typeof targetId==='string'&&Object.hasOwn(w.members,targetId)?w.members[targetId]:null;if(!m||m.role==='owner'||!['admin','member'].includes(next))fail(400,'Invalid role change.');m.role=next;if(next==='member')for(const [k,v] of Object.entries(w.invites))if(v.by===targetId)delete w.invites[k];persist();return {ok:true}}
 function leave(uid,wid){const [w,m]=member(uid,wid);if(m.role==='owner')fail(409,'The owner cannot leave their own world.');delete w.members[uid];for(const [k,v] of Object.entries(w.invites))if(v.by===uid)delete w.invites[k];persist();onRevoke(uid,wid);return {ok:true}}
 function authorize(uid,wid){const [w,m]=member(uid,wid);return {id:w.id,seed:w.seed,role:m.role}}
 return {list,create,rename,alias,roster,invite,pending,accept,revokeInvite,invitations,remove,role,leave,authorize};
}
if(typeof module!=='undefined')module.exports={createAccess};
