/* Current Monday–Sunday week plus the next three weeks, in the gym's time zone. */
(() => {
  "use strict";
  const el=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const key=d=>d.toISOString().slice(0,10);
  const label=k=>new Intl.DateTimeFormat("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(k+"T12:00:00Z"));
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
    host.classList.add("month-calendar","four-week-calendar");
    const {start,end}=range(today);
    const heading=el("div","calendar-title"),title=el("div","month-title");
    title.append(el("h3","","THE NEXT 4 WEEKS"),el("span","week-range",new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).formatRange(start,end)));
    heading.append(title);host.append(heading);
    const grid=el("div","calendar-grid");grid.setAttribute("role","grid");grid.setAttribute("aria-label","Current week and the next three weeks");
    ["MON","TUE","WED","THU","FRI","SAT","SUN"].forEach(day=>{const node=el("div","weekday",day);node.setAttribute("role","columnheader");grid.append(node);});
    grid.style.gridTemplateRows="24px repeat(4,minmax(0,1fr))";
    for(let i=0;i<28;i++) {
      const date=new Date(start);date.setUTCDate(date.getUTCDate()+i);const dateKey=key(date);
      const matches=events.filter(event=>event.date<=dateKey&&(event.endDate||event.date)>=dateKey);
      const cell=el("div",`day${i<7?" current-week":""}${dateKey===today.key?" today":""}`);cell.dataset.date=dateKey;cell.setAttribute("role","gridcell");cell.setAttribute("aria-label",`${label(dateKey)}, ${matches.length} events`);
      const top=el("div","day-top"),number=el("span","day-number",date.getUTCDate());if(dateKey===today.key){number.setAttribute("aria-current","date");}top.append(number);cell.append(top);
      if(i===0||date.getUTCDate()===1)number.append(el("span","day-month",new Intl.DateTimeFormat("en-US",{month:"short",timeZone:"UTC"}).format(date)));
      matches.slice(0,2).forEach(event=>{
        const button=el("button","month-event");button.type="button";
        const time=event.date<dateKey?"CONTINUES":formatTime(event.time);
        button.append(el("span","month-event-time",time),el("span","month-event-title",event.title));
        button.title=[time,event.title,event.location,event.detail].filter(Boolean).join(" · ");button.setAttribute("aria-label",`${time}, ${event.title}. Open event details`);button.addEventListener("click",()=>details(dateKey,[event],formatTime));cell.append(button);
      });
      if(matches.length>2){const more=el("button","more-events",`+${matches.length-2}`);more.type="button";more.setAttribute("aria-label",`Show all ${matches.length} events on ${label(dateKey)}`);more.addEventListener("click",()=>details(dateKey,matches,formatTime));top.append(more);}
      grid.append(cell);
    }
    host.append(grid);
    if(notices.length){const button=el("button","month-notices",`Scheduled gym notices (${notices.length})`);button.type="button";button.addEventListener("click",()=>details(null,[],formatTime,notices));host.append(button);}
  }
  window.BoardFourWeekCalendar=Object.freeze({render,range});
})();
