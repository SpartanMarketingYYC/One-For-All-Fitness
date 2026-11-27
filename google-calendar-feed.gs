/**
 * ONE FOR ALL FITNESS — READ-ONLY PUBLIC EVENT FEED
 * Paste into a new Google Apps Script project owned by the gym calendar owner.
 * Deploy as a Web app, execute as Me, access Anyone. See themed-calendar-setup.html.
 * Metadata comes ONLY from Google's public iCal feed. CalendarApp supplies dates
 * and expanded recurrence instances; owner-only titles/descriptions are never read.
 */
const OFA_CALENDAR_ID = 'oneforallfitnessyyc@gmail.com';
const OFA_TIME_ZONE = 'America/Edmonton';

function doGet(e) {
  const callback = String((e && e.parameter && e.parameter.callback) || '');
  if (callback && !/^ofaCalendar_[A-Za-z0-9_]{1,90}$/.test(callback)) return ContentService.createTextOutput('{"ok":false,"error":"Invalid callback"}').setMimeType(ContentService.MimeType.JSON);
  let result;
  try { result = readPublicGymEvents_(); }
  catch (error) { result = {ok:false,error:String(error.message || 'The public calendar feed is unavailable.')}; }
  const json = JSON.stringify(result).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  return ContentService.createTextOutput(callback ? callback+'('+json+');' : json).setMimeType(callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}

function readPublicGymEvents_() {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'ofa-public-v1-'+Utilities.formatDate(new Date(),OFA_TIME_ZONE,'yyyy-MM-dd');
  const saved = cache.get(cacheKey);
  if (saved) return JSON.parse(saved);
  const response = UrlFetchApp.fetch('https://calendar.google.com/calendar/ical/'+encodeURIComponent(OFA_CALENDAR_ID)+'/public/basic.ics',{muteHttpExceptions:true,followRedirects:false});
  const ics = response.getContentText();
  if (response.getResponseCode() !== 200 || !ics.includes('BEGIN:VCALENDAR')) throw new Error('Google public event data is unavailable. Enable public viewing of event details on the gym calendar.');
  if (ics.length > 3000000) throw new Error('The public calendar is too large for this feed. Use a separate gym-events calendar.');
  const metadata = publicMetadata_(ics);
  const calendar = CalendarApp.getCalendarById(OFA_CALENDAR_ID);
  if (!calendar) throw new Error('The script owner cannot read the configured gym calendar. Use its owner account.');
  const calendarZone = calendar.getTimeZone();
  const month = Utilities.formatDate(new Date(),OFA_TIME_ZONE,'yyyy-MM')+'-01';
  const first = Utilities.parseDate(month,OFA_TIME_ZONE,'yyyy-MM-dd');
  const from = new Date(first.getTime()-8*86400000), to = new Date(first.getTime()+104*86400000);
  const instances = calendar.getEvents(from,to).sort((a,b)=>a.getStartTime()-b.getStartTime());
  const events = [];
  for (let i=0; i<instances.length && events.length<500; i++) {
    const instance = instances[i], records = metadata[instance.getId()];
    const visibility = instance.getVisibility();
    if (visibility === CalendarApp.Visibility.PRIVATE || visibility === CalendarApp.Visibility.CONFIDENTIAL) continue;
    if (!records) continue; // Nothing owner-only is published.
    const start = instance.getStartTime(), end = instance.getEndTime();
    const master = records.find(record=>!record['RECURRENCE-ID']);
    const override = records.find(record=>record['RECURRENCE-ID'] && icsDate_(record.DTSTART,record._startZone || calendarZone) === start.getTime());
    // A detached recurring instance must match its own public DTSTART.
    const details = override ? Object.assign({},master || {},override) : master;
    if (!details || details.STATUS === 'CANCELLED' || /^(PRIVATE|CONFIDENTIAL)$/.test(details.CLASS || '')) continue;
    const allDay = instance.isAllDayEvent();
    events.push({
      id:instance.getId()+'_'+start.toISOString(),
      start:allDay ? Utilities.formatDate(start,calendarZone,'yyyy-MM-dd') : start.toISOString(),
      end:allDay ? Utilities.formatDate(end,calendarZone,'yyyy-MM-dd') : end.toISOString(),
      allDay:allDay,
      title:details.SUMMARY || 'Gym event',detail:details.DESCRIPTION || '',location:details.LOCATION || ''
    });
  }
  const result = {ok:true,version:1,calendarId:OFA_CALENDAR_ID,timeZone:calendarZone,generatedAt:new Date().toISOString(),windowStart:from.toISOString(),windowEnd:to.toISOString(),truncated:events.length===500,events:events};
  const json = JSON.stringify(result);
  if (json.length < 45000) {try{cache.put(cacheKey,json,60);}catch(_){/* Cache is optional. */}}
  return result;
}

// Unfold iCalendar text and read only public VEVENT metadata, not alarms.
function publicMetadata_(ics) {
  const lines = ics.replace(/\r?\n[ \t]/g,'').split(/\r?\n/), result = Object.create(null);
  let event = null, depth = 0;
  lines.forEach(line=>{
    if (line === 'BEGIN:VEVENT') {event={};depth=1;return;}
    if (!event) return;
    if (line.startsWith('BEGIN:')) {depth++;return;}
    if (line === 'END:VEVENT') {
      if (event.UID) {if(!result[event.UID])result[event.UID]=[];result[event.UID].push(event);}
      event=null;depth=0;return;
    }
    if (line.startsWith('END:')) {depth--;return;}
    if (depth !== 1) return;
    let colon=-1,quoted=false;
    for(let i=0;i<line.length;i++){if(line[i]==='"')quoted=!quoted;if(line[i]===':'&&!quoted){colon=i;break;}}
    if(colon<0)return;
    const header=line.slice(0,colon),name=header.split(';')[0].toUpperCase();
    if(!['UID','SUMMARY','DESCRIPTION','LOCATION','CLASS','STATUS','DTSTART','RECURRENCE-ID'].includes(name))return;
    event[name]=line.slice(colon+1).replace(/\\([nN,;\\])/g,(_,letter)=>/[nN]/.test(letter)?'\n':letter);
    if(name==='DTSTART'){const tz=header.match(/(?:^|;)TZID=(?:"([^"]+)"|([^;]+))/i);event._startZone=tz?(tz[1]||tz[2]):'';}
  });
  return result;
}

function icsDate_(value,zone) {
  if(!value)return NaN;
  try {
    if(/^\d{8}$/.test(value))return Utilities.parseDate(value,zone,'yyyyMMdd').getTime();
    if(/^\d{8}T\d{6}Z$/.test(value))return Date.parse(value.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,'$1-$2-$3T$4:$5:$6Z'));
    if(/^\d{8}T\d{6}$/.test(value))return Utilities.parseDate(value,zone,"yyyyMMdd'T'HHmmss").getTime();
  }catch(_){return NaN;}
  return NaN;
}
