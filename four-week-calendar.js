/* Current Monday–Sunday week plus the next three weeks, in the gym's time zone. */
(() => {
  "use strict";
  const el=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const key=d=>d.toISOString().slice(0,10);
  const label=k=>new Intl.DateTimeFormat("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(k+"T12:00:00Z"));
  let view=null, selectedKey="", selectedIndex=0, notePage=0, elapsed=0, lastTick=0, resizeFrame=0;
  const eventKey=event=>event.id||`${event.date}|${event.time}|${event.title}`;
  function markSelected(){
    if(!view)return;
    view.host.querySelectorAll(".month-event").forEach(button=>button.classList.toggle("selected-event",button.dataset.eventKey===selectedKey));
  }
  function fitNotes(text){
    const {notes,text:node}=view;
    const characters=Array.from(text),pages=[];let cursor=0;
    while(cursor<characters.length){
      let low=1,high=characters.length-cursor,best=1;
      while(low<=high){const count=Math.floor((low+high)/2);node.textContent=characters.slice(cursor,cursor+count).join("");if(node.getBoundingClientRect().height<=notes.clientHeight+.5){best=count;low=count+1;}else high=count-1;}
      let chunk=characters.slice(cursor,cursor+best).join("");
      if(cursor+best<characters.length){const boundary=Math.max(chunk.lastIndexOf(" "),chunk.lastIndexOf("\n"));if(boundary>chunk.length/2){chunk=chunk.slice(0,boundary+1);best=Array.from(chunk).length;}}
      pages.push(chunk.trim());cursor+=best;
    }
    return pages.length?pages:["No notes added to this event."];
  }
  function showFocus(reflow=true){
    if(!view)return;
    const event=view.events[selectedIndex];
    if(!event){view.focus.hidden=true;view.host.classList.remove("has-event-focus");return;}
    view.focus.hidden=false;view.host.classList.add("has-event-focus");selectedKey=eventKey(event);
    view.meta.textContent=[label(event.date),view.formatTime(event.time),event.location].filter(Boolean).join(" · ");
    view.title.textContent=event.title;
    if(reflow){const overflowTitle=view.title.scrollHeight>view.title.clientHeight+4?event.title:"";const overflowLocation=view.meta.scrollWidth>view.meta.clientWidth+1?event.location:"";view.pages=fitNotes([overflowTitle,overflowLocation,event.detail].filter(Boolean).join("\n\n"));}
    notePage=Math.min(notePage,view.pages.length-1);
    view.text.textContent=view.pages[notePage];
    view.counter.textContent=`Event ${selectedIndex+1} of ${view.events.length}${view.pages.length>1?` · Notes ${notePage+1} of ${view.pages.length}`:""}`;
    view.previous.disabled=view.next.disabled=view.events.length===1&&view.pages.length===1;
    markSelected();
  }
  function moveFocus(direction=1){
    if(!view?.events.length)return;
    if(direction>0&&notePage+1<view.pages.length){notePage++;showFocus(false);}
    else if(direction<0&&notePage>0){notePage--;showFocus(false);}
    else{selectedIndex=(selectedIndex+direction+view.events.length)%view.events.length;notePage=0;showFocus();if(direction<0){notePage=view.pages.length-1;showFocus(false);}}
    elapsed=0;
  }
  function selectFocus(event){
    if(!view)return;const index=view.events.findIndex(item=>eventKey(item)===eventKey(event));
    if(index>=0){selectedIndex=index;notePage=0;elapsed=0;showFocus();}
  }
  function layout(){
    resizeFrame=0;if(!view)return;
    const rect=view.host.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
    const scale=Math.max(.85,Math.min(rect.width/940,rect.height/620));
    view.host.style.setProperty("--calendar-scale",scale.toFixed(3));
    view.host.classList.toggle("calendar-compact",rect.height<500);
    showFocus();
  }
  function requestLayout(){if(!resizeFrame)resizeFrame=requestAnimationFrame(layout);}
  function tick({active,paused,now=Date.now()}){
    if(!view||view.host.hidden||!view.host.isConnected)return;
    if(active&&!paused&&!document.getElementById("eventDialog").open&&!document.getElementById("settingsDialog").open&&lastTick){elapsed+=Math.max(0,Math.min(now-lastTick,1000));if(elapsed>=7000)moveFocus();}
    lastTick=now;
  }
  function details(date,events,formatTime,notices=[]) {
    const dialog=document.getElementById("eventDialog"),body=document.getElementById("eventDetails");
    document.getElementById("eventDialogTitle").textContent=date?label(date):"Scheduled gym notices";
    body.replaceChildren();
    events.forEach(event=>{
      const article=el("article","event-detail-card");
      article.append(el("p","event-detail-time",event.date<date?"CONTINUES TODAY":formatTime(event.time)),el("h3","",event.title));
      if(event.endDate && event.endDate!==event.date)article.append(el("p","event-detail-range",`${label(event.date)} – ${label(event.endDate)}`));
      if(event.location)article.append(el("p","event-detail-location",event.location));
      if(event.detail)article.append(el("p","",event.detail));
      body.append(article);
    });
    notices.forEach(notice=>{const article=el("article","event-detail-card");article.append(el("p","event-detail-time",notice.when),el("h3","",notice.title),el("p","",notice.detail));body.append(article);});
    if(!dialog.open)dialog.showModal();
  }
  function range(today){
    const start=new Date(Date.UTC(today.year,today.month-1,today.day));start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
    const end=new Date(start);end.setUTCDate(end.getUTCDate()+27);return {start,end};
  }
  function render(host,{today,events,notices,formatTime}) {
    if(view?.observer)view.observer.disconnect();if(resizeFrame){cancelAnimationFrame(resizeFrame);resizeFrame=0;}
    host.classList.add("month-calendar","four-week-calendar");
    const {start,end}=range(today);
    const heading=el("div","calendar-title"),title=el("div","month-title");
    title.append(el("h3","","THE NEXT 4 WEEKS"),el("span","week-range",new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).formatRange(start,end)));
    heading.append(title);host.append(heading);
    const grid=el("div","calendar-grid");grid.setAttribute("role","grid");grid.setAttribute("aria-label","Current week and the next three weeks");
    ["MON","TUE","WED","THU","FRI","SAT","SUN"].forEach(day=>{const node=el("div","weekday",day);node.setAttribute("role","columnheader");grid.append(node);});
    grid.style.gridTemplateRows="calc(24px * var(--calendar-scale, 1)) repeat(4,minmax(0,1fr))";
    for(let i=0;i<28;i++) {
      const date=new Date(start);date.setUTCDate(date.getUTCDate()+i);const dateKey=key(date);
      const matches=events.filter(event=>event.date<=dateKey&&(event.endDate||event.date)>=dateKey);
      const cell=el("div",`day${i<7?" current-week":""}${dateKey===today.key?" today":""}`);cell.dataset.date=dateKey;cell.setAttribute("role","gridcell");cell.setAttribute("aria-label",`${label(dateKey)}, ${matches.length} events`);
      const top=el("div","day-top"),number=el("span","day-number",date.getUTCDate());if(dateKey===today.key){number.setAttribute("aria-current","date");}top.append(number);cell.append(top);
      if(i===0||date.getUTCDate()===1)number.append(el("span","day-month",new Intl.DateTimeFormat("en-US",{month:"short",timeZone:"UTC"}).format(date)));
      matches.slice(0,1).forEach(event=>{
        const button=el("button","month-event");button.type="button";
        const time=event.date<dateKey?"CONTINUES":formatTime(event.time);
        button.append(el("span","month-event-time",time),el("span","month-event-title",event.title));
        button.dataset.eventKey=eventKey(event);button.title=[time,event.title,event.location,event.detail].filter(Boolean).join(" · ");button.setAttribute("aria-label",`${time}, ${event.title}. Open event details`);button.addEventListener("click",()=>{selectFocus(event);details(dateKey,[event],formatTime);});cell.append(button);
      });
      if(matches.length>1){const more=el("button","more-events",`+${matches.length-1}`);more.type="button";more.setAttribute("aria-label",`Show all ${matches.length} events on ${label(dateKey)}`);more.addEventListener("click",()=>details(dateKey,matches,formatTime));top.append(more);}
      grid.append(cell);
    }
    host.append(grid);
    const inRange=events.filter(event=>event.date<=key(end)&&(event.endDate||event.date)>=key(start));
    const focusEvents=[...inRange.filter(event=>(event.endDate||event.date)>=today.key),...inRange.filter(event=>(event.endDate||event.date)<today.key)];
    const previousIndex=focusEvents.findIndex(event=>eventKey(event)===selectedKey);selectedIndex=previousIndex>=0?previousIndex:0;if(previousIndex<0){notePage=0;elapsed=0;}
    const focus=el("section","calendar-focus");focus.setAttribute("aria-label","Event notes");
    const meta=el("p","focus-meta"),focusTitle=el("h4","focus-title"),notes=el("div","focus-notes"),text=el("p","focus-note-text");notes.append(text);
    const footer=el("div","focus-footer"),counter=el("span","focus-counter"),controls=el("div","focus-controls");
    const previous=el("button","","Previous"),next=el("button","","Next"),expand=el("button","","Full details");
    [previous,next,expand].forEach(button=>button.type="button");previous.setAttribute("aria-label","Previous event or notes page");next.setAttribute("aria-label","Next event or notes page");
    previous.addEventListener("click",()=>moveFocus(-1));next.addEventListener("click",()=>moveFocus(1));expand.addEventListener("click",()=>{const event=view.events[selectedIndex];if(event)details(event.date,[event],formatTime);});controls.append(previous,next,expand);footer.append(counter,controls);
    focus.append(meta,focusTitle,notes,footer);host.append(focus);
    view={host,focus,events:focusEvents,formatTime,meta,title:focusTitle,notes,text,counter,previous,next,pages:[""],observer:null};
    if(window.ResizeObserver){view.observer=new ResizeObserver(requestLayout);view.observer.observe(host);view.observer.observe(notes);}
    requestLayout();
    if(notices.length){const button=el("button","month-notices",`Scheduled gym notices (${notices.length})`);button.type="button";button.addEventListener("click",()=>details(null,[],formatTime,notices));host.append(button);}
  }
  window.addEventListener("resize",requestLayout);
  window.BoardFourWeekCalendar=Object.freeze({render,range,tick});
})();
