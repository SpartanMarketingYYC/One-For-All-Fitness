/* Public ESPN RSS with publisher-provided CORS support, including GitHub Pages. */
(() => {
 "use strict";
 function feedUrl(value){
  let url;try{url=new URL(String(value||''));}catch(_){throw new Error('Enter a valid ESPN RSS address.');}
  if(url.protocol!=='https:'||!['www.espn.com','espn.com','sports.espn.go.com'].includes(url.hostname)||!url.pathname.startsWith('/espn/rss/')||url.username||url.password||(url.port&&url.port!=='443'))throw new Error('Use a public HTTPS ESPN RSS feed.');
  url.hash='';return url.href;
 }
 function parse(payload,maxItems=12){
  if(!payload?.ok||typeof payload.xml!=='string'||payload.xml.length>2000000||/<!DOCTYPE|<!ENTITY/i.test(payload.xml))throw new Error(payload?.error||'The RSS feed is unavailable.');
  const doc=new DOMParser().parseFromString(payload.xml,'text/xml');
  if(doc.querySelector('parsererror')||!['rss','RDF','feed'].includes(doc.documentElement.localName))throw new Error('The publisher returned a page instead of RSS.');
  const entries=Array.from(doc.getElementsByTagNameNS('*','item')).concat(Array.from(doc.getElementsByTagNameNS('*','entry')));
  const seen=new Set(),items=[];
  for(const entry of entries){
   const child=name=>Array.from(entry.children).find(node=>node.localName===name);
   const decoder=document.createElement('textarea');decoder.innerHTML=(child('title')?.textContent||'').replace(/<[^>]*>/g,' ');
   const title=decoder.value.replace(/\s+/g,' ').trim().slice(0,300);if(!title||seen.has(title))continue;seen.add(title);
   const linkNode=child('link');let link=linkNode?.getAttribute('href')||linkNode?.textContent||'';
   try{const url=new URL(link);link=['http:','https:'].includes(url.protocol)?url.href:'';}catch(_){link='';}
   items.push({title,link});if(items.length>=maxItems)break;
  }
  if(!items.length)throw new Error('The RSS feed contained no headlines.');
  const fetchedAt=Date.parse(payload.fetchedAt);if(!Number.isFinite(fetchedAt))throw new Error('The RSS update time is missing.');
  return{items,fetchedAt};
 }
 async function load(url){
  if(!['http:','https:'].includes(location.protocol))throw new Error('Open the hosted board or Start-Board.cmd to connect to ESPN.');
  const source=feedUrl(url);
  try{
   const response=await fetch(source,{mode:'cors',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw new Error('ESPN RSS returned HTTP '+response.status+'.');
   const reader=response.body.getReader(),decoder=new TextDecoder();let xml='',bytes=0;
   try{while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>2000000){await reader.cancel();throw new Error('The RSS feed is too large.');}xml+=decoder.decode(chunk.value,{stream:true});}xml+=decoder.decode();}finally{reader.releaseLock();}
   const payload={ok:true,xml,fetchedAt:new Date().toISOString(),feedUrl:source};parse(payload,1);return payload;
  }catch(error){
   if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw new Error('ESPN sports headlines could not load. '+error.message);
   const endpoint=new URL('api/espn',location.href);endpoint.searchParams.set('feed',source);
   const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(15000)});
   let payload;try{payload=await response.json();}catch(_){throw new Error('ESPN is unavailable. The local RSS connection is not running.');}
   if(!response.ok||!payload.ok)throw new Error(payload.error||'The RSS connection is unavailable.');return payload;
  }
 }
 window.BoardNews=Object.freeze({feedUrl,parse,load});
})();
