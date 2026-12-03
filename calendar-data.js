/* Read-only event feed for the board's own themed calendar. No iframe or API key. */
(() => {
  "use strict";
  let callbackNumber = 0;
  function feedUrl(value) {
    const input = String(value || "").trim();
    if (!input) return "";
    let url;
    try { url = new URL(input); } catch (_) { throw new Error("Paste the Web app URL from the Google feed setup guide."); }
    if (url.protocol !== "https:" || url.hostname !== "script.google.com" || !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) || url.username || url.password) throw new Error("Use your deployed Google Apps Script Web app URL ending in /exec, not the calendar embed link.");
    url.search = ""; url.hash = "";
    return url.href;
  }
  function plainText(value, limit = 600, preserveLines = false) {
    const text = String(value || "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<br\s*\/?\s*>/gi,preserveLines?"\n":" ").replace(/<\/(?:p|div|li|h[1-6])>/gi,preserveLines?"\n":" ").replace(/<[^>]*>/g," ");
    const decoder = document.createElement("textarea"); decoder.innerHTML = text;
    const decoded=preserveLines?decoder.value.replace(/\r\n?/g,"\n").replace(/[^\S\n]+/g," ").split("\n").map(line=>line.trim()).join("\n").replace(/\n{3,}/g,"\n\n"):decoder.value.replace(/\s+/g," ");
    return decoded.trim().slice(0,limit);
  }
  function keyAt(instant, timeZone) {
    const parts = new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(instant));
    const get = type => parts.find(p=>p.type===type).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }
  function normalize(payload, calendarId, timeZone) {
    if (!payload || payload.ok !== true) throw new Error(payload?.error || "The event feed did not return calendar data.");
    if (String(payload.calendarId || "").toLowerCase() !== calendarId.toLowerCase()) throw new Error("This feed belongs to another calendar. Check its calendar ID.");
    if (!Array.isArray(payload.events) || payload.events.length > 500) throw new Error("The event feed format is invalid.");
    const events = payload.events.map(item => {
      const allDay = item.allDay === true;
      let date, endDate, startMs, endMs, time = "";
      if (allDay) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.start) || !/^\d{4}-\d{2}-\d{2}$/.test(item.end)) throw new Error("An all-day event has invalid dates.");
        startMs = Date.parse(`${item.start}T00:00:00Z`); endMs = Date.parse(`${item.end}T00:00:00Z`);
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs || new Date(startMs).toISOString().slice(0,10) !== item.start || new Date(endMs).toISOString().slice(0,10) !== item.end) throw new Error("An all-day event has invalid dates.");
        date = item.start; endDate = new Date(endMs-86400000).toISOString().slice(0,10);
      } else {
        if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(item.start || "") || !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(item.end || "")) throw new Error("A timed event needs an explicit time zone.");
        startMs = Date.parse(item.start); endMs = Date.parse(item.end);
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) throw new Error("A calendar event has invalid times.");
        date = keyAt(startMs,timeZone); endDate = keyAt(endMs-1,timeZone);
        const parts = new Intl.DateTimeFormat("en-GB",{timeZone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(startMs));
        time = `${parts.find(p=>p.type==="hour").value}:${parts.find(p=>p.type==="minute").value}`;
      }
      return {id:String(item.id || ""),date,endDate,time,allDay,startMs,endMs,title:plainText(item.title,140) || "Gym event",detail:plainText(item.detail,10000,true),location:plainText(item.location,180)};
    }).sort((a,b)=>`${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    const generatedAt = Date.parse(payload.generatedAt);
    if (!Number.isFinite(generatedAt)) throw new Error("The feed is missing its update time.");
    return {events,generatedAt,truncated:payload.truncated === true};
  }
  function load(urlValue) {
    const endpoint = feedUrl(urlValue);
    return new Promise((resolve,reject) => {
      const callback = `ofaCalendar_${Date.now()}_${++callbackNumber}`;
      const script = document.createElement("script");
      let settled = false;
      const finish = (error,data) => {
        if (settled) return; settled = true; clearTimeout(timer); script.remove();
        // A slow reply after a timeout must not throw in the display page.
        window[callback] = ()=>{}; setTimeout(()=>{delete window[callback];},60000);
        if (error) reject(error); else resolve(data);
      };
      window[callback] = data => finish(null,data);
      const url = new URL(endpoint); url.searchParams.set("callback",callback); url.searchParams.set("t",String(Date.now()));
      script.async = true; script.referrerPolicy = "no-referrer"; script.src = url.href;
      script.onerror = () => finish(new Error("The Google event feed could not be loaded. Check its deployment access and your connection."));
      const timer = setTimeout(()=>finish(new Error("Google did not respond. The board will retry automatically.")),20000);
      document.head.append(script);
    });
  }
  window.BoardCalendarData = Object.freeze({feedUrl,normalize,load,keyAt});
})();
