/* This week and next week. Event text fits inside the two full-height rows. */
(() => {
  "use strict";
  const el=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const key=date=>date.toISOString().slice(0,10);
  const label=value=>new Intl.DateTimeFormat("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(value+"T12:00:00Z"));
  const eventKey=event=>event.id||[event.date,event.time,event.title].join("|");
  let view=null,resizeFrame=0,elapsed=0,lastTick=0;
  function details(date,events,formatTime,notices=[]) {
    const dialog=document.getElementById("eventDialog"),body=document.getElementById("eventDetails");
    document.getElementById("eventDialogTitle").textContent=date?label(date):"Scheduled gym notices";
    body.replaceChildren();
    events.forEach(event=>{
      const article=el("article","event-detail-card");
      article.append(el("p","event-detail-time",event.date<date?"CONTINUES TODAY":formatTime(event.time)),el("h3","",event.title));
      if(event.endDate&&event.endDate!==event.date)article.append(el("p","event-detail-range",label(event.date)+" – "+label(event.endDate)));
      if(event.location)article.append(el("p","event-detail-location",event.location));
      if(event.detail)article.append(el("p","",event.detail));
      body.append(article);
    });
    notices.forEach(notice=>{const article=el("article","event-detail-card");article.append(el("p","event-detail-time",notice.when),el("h3","",notice.title),el("p","",notice.detail));body.append(article);});
    if(!dialog.open)dialog.showModal();
  }
  function range(today) {
    const start=new Date(Date.UTC(today.year,today.month-1,today.day));
    start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
    const end=new Date(start);end.setUTCDate(end.getUTCDate()+13);
    return {start,end};
  }
  function paint(item,start,end) {
    const boundary=item.titleLength;
    item.title.textContent=item.characters.slice(start,Math.min(end,boundary)).join("").trim();
    item.notes.textContent=item.characters.slice(Math.max(start,boundary+1),end).join("").trim();
  }
  function fits(item) {return item.body.getBoundingClientRect().height<=item.viewport.clientHeight+.5&&item.body.scrollWidth<=item.viewport.clientWidth+1;}
  function showPage(item) {
    const total=item.characters.length;
    item.start=Math.max(0,Math.min(item.start,total-1));
    paint(item,item.start,total);
    if(fits(item)){item.end=total;return;}
    let low=1,high=total-item.start,best=1;
    while(low<=high){
      const count=Math.floor((low+high)/2);paint(item,item.start,item.start+count);
      if(fits(item)){best=count;low=count+1;}else high=count-1;
    }
    let chunk=item.characters.slice(item.start,item.start+best).join("");
    const boundary=Math.max(chunk.lastIndexOf(" "),chunk.lastIndexOf("\n"));
    if(boundary>chunk.length/2)best=Array.from(chunk.slice(0,boundary+1)).length;
    item.end=item.start+best;paint(item,item.start,item.end);
  }
  function prepare(item) {
    const event=item.events[item.eventIndex];
    const notes=[event.location,event.detail].filter(Boolean).join("\n");
    const raw=event.title+(notes?"\n"+notes:"");
    if(raw!==item.raw){item.start=0;item.raw=raw;}
    item.characters=Array.from(raw);item.titleLength=Array.from(event.title).length;
    const time=event.date<item.date?"CONTINUES":event.time?view.formatTime(event.time):"";
    item.time.textContent=time;item.time.hidden=!time;
    item.button.title=[view.formatTime(event.time),event.title,event.location,event.detail].filter(Boolean).join(" · ");
    item.button.setAttribute("aria-label",event.title+". Open full details for "+label(item.date));
    // Use this date's available space, rather than a fixed 14–18px font band.
    const box=item.button.getBoundingClientRect();
    const padding=getComputedStyle(item.button);
    const innerHeight=Math.max(1,box.height-parseFloat(padding.paddingTop)-parseFloat(padding.paddingBottom)-2);
    const preferredMinimum=notes?Math.max(14,Math.min(item.viewport.clientWidth/6.3,innerHeight/4.5)):14;
    let low=Math.round(preferredMinimum*10),high=Math.round(Math.max(preferredMinimum,innerHeight)*10),best=low;
    while(low<=high){
      const candidate=Math.floor((low+high)/2);
      item.button.style.fontSize=(candidate/10)+"px";paint(item,0,item.characters.length);
      if(fits(item)){best=candidate;low=candidate+1;}else high=candidate-1;
    }
    item.button.style.fontSize=(best/10)+"px";
    showPage(item);
  }
  function layout() {
    resizeFrame=0;if(!view||view.host.hidden||!view.host.isConnected)return;
    const rect=view.host.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
    const scale=Math.max(1,Math.min(rect.width/940,rect.height/620));
    view.host.style.setProperty("--calendar-scale",scale.toFixed(3));
    const dateBox=view.host.querySelector(".day")?.getBoundingClientRect();
    if(dateBox){const dayFont=Math.max(14,Math.min(dateBox.width*.15,dateBox.height*.16));view.host.style.setProperty("--calendar-day-font",dayFont.toFixed(2)+"px");}
    view.cells.forEach(item=>prepare(item));
    view.host.dataset.layoutWidth=rect.width.toFixed(1);view.host.dataset.layoutHeight=rect.height.toFixed(1);
  }
  function requestLayout(){if(!resizeFrame)resizeFrame=requestAnimationFrame(layout);}
  function tick({active,paused,now=Date.now()}) {
    if(!view||view.host.hidden||!view.host.isConnected)return;
    if(active&&!paused&&!document.getElementById("eventDialog").open&&!document.getElementById("settingsDialog").open&&lastTick){
      elapsed+=Math.max(0,Math.min(now-lastTick,1000));
      if(elapsed>=7000){
        view.cells.forEach(item=>{
          if(item.end<item.characters.length){item.start=item.end;showPage(item);}
          else if(item.events.length>1||item.start>0){item.eventIndex=(item.eventIndex+1)%item.events.length;item.start=0;item.raw="";prepare(item);}
        });
        elapsed=0;
      }
    }
    lastTick=now;
  }
  function render(host,{today,events,notices,formatTime}) {
    const previous=new Map((view?.cells||[]).map(item=>[item.date,{eventKey:eventKey(item.events[item.eventIndex]),start:item.start,raw:item.raw}]));
    if(view?.observer)view.observer.disconnect();
    if(resizeFrame){cancelAnimationFrame(resizeFrame);resizeFrame=0;}
    host.classList.remove("has-event-focus","calendar-compact");
    host.classList.add("month-calendar","four-week-calendar","calendar-boxes");
    host.classList.toggle("has-local-notices",Boolean(notices.length));
    const {start,end}=range(today),heading=el("div","calendar-title"),title=el("div","month-title");
    title.append(el("h3","","NEXT 2 WEEKS"),el("span","week-range",new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).formatRange(start,end)));
    heading.append(title);host.append(heading);
    const grid=el("div","calendar-grid");grid.setAttribute("role","grid");grid.setAttribute("aria-label","Current week and next week");
    grid.style.gridTemplateRows="calc(25px * var(--calendar-scale, 1)) repeat(2,minmax(0,1fr))";
    ["MON","TUE","WED","THU","FRI","SAT","SUN"].forEach(day=>{const node=el("div","weekday",day);node.setAttribute("role","columnheader");grid.append(node);});
    const cells=[];
    for(let i=0;i<14;i++){
      const date=new Date(start);date.setUTCDate(date.getUTCDate()+i);
      const dateKey=key(date),matches=events.filter(event=>event.date<=dateKey&&(event.endDate||event.date)>=dateKey);
      const cell=el("div","day"+(i<7?" current-week":"")+(dateKey===today.key?" today":""));
      cell.dataset.date=dateKey;cell.setAttribute("role","gridcell");cell.setAttribute("aria-label",label(dateKey)+", "+matches.length+" events");
      const top=el("div","day-top"),number=el("span","day-number",date.getUTCDate());
      if(dateKey===today.key)number.setAttribute("aria-current","date");
      if(i===0||date.getUTCDate()===1)number.append(el("span","day-month",new Intl.DateTimeFormat("en-US",{month:"short",timeZone:"UTC"}).format(date)));
      top.append(number);cell.append(top);
      if(matches.length){
        const old=previous.get(dateKey),oldIndex=matches.findIndex(event=>eventKey(event)===old?.eventKey);
        const button=el("button","calendar-event"),time=el("span","cell-event-time"),viewport=el("div","cell-event-viewport"),body=el("div","cell-event-body"),eventTitle=el("p","cell-event-title"),notesNode=el("p","cell-event-notes");
        button.type="button";body.append(eventTitle,notesNode);viewport.append(body);button.append(time,viewport);cell.append(button);
        const item={date:dateKey,events:matches,eventIndex:oldIndex>=0?oldIndex:0,start:oldIndex>=0?old.start:0,end:0,raw:oldIndex>=0?old.raw:"",button,time,viewport,body,title:eventTitle,notes:notesNode,characters:[],titleLength:0};
        button.addEventListener("click",()=>details(dateKey,[item.events[item.eventIndex]],formatTime));cells.push(item);
        if(matches.length>1){const more=el("button","more-events","+"+(matches.length-1));more.type="button";more.setAttribute("aria-label","Show all "+matches.length+" events on "+label(dateKey));more.addEventListener("click",()=>details(dateKey,matches,formatTime));top.append(more);}
      }
      grid.append(cell);
    }
    host.append(grid);
    if(notices.length){const button=el("button","month-notices","Scheduled gym notices ("+notices.length+")");button.type="button";button.addEventListener("click",()=>details(null,[],formatTime,notices));host.append(button);}
    view={host,cells,formatTime,observer:null};
    if(window.ResizeObserver){view.observer=new ResizeObserver(requestLayout);view.observer.observe(host);const firstDate=grid.querySelector(".day");if(firstDate)view.observer.observe(firstDate);cells.forEach(item=>view.observer.observe(item.button));}
    requestLayout();
  }
  window.addEventListener("resize",requestLayout);
  window.visualViewport?.addEventListener("resize",requestLayout);
  if(document.fonts?.ready)document.fonts.ready.then(requestLayout);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)requestLayout();});
  window.BoardFourWeekCalendar=Object.freeze({version:16,render,range,tick});
})();

