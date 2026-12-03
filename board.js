/* The right-panel timer never replaces or touches the video. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  const calendarSource = window.BoardCalendarSource;
  const calendarData = window.BoardCalendarData;
  const newsFeed = window.BoardNews;
  const STORAGE_KEY = "ofa-fitness-board-v1";
  const defaults = clone(window.BOARD_CONFIG);
  let config = clone(defaults);
  let stored;
  try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_) { /* Private / file storage may be unavailable. */ }
  if (stored && typeof stored === "object") {
    config = { ...defaults, ...stored, video: { ...defaults.video, ...stored.video }, calendar: { ...defaults.calendar, ...stored.calendar }, news: {...defaults.news,...stored.news} };
    // Replace the first version's sample notices, while retaining chosen media.
    if ((stored.contentRevision || 1) < 2) {
      config.contentRevision = 2;
      config.calendar.notices = clone(defaults.calendar.notices);
      if (config.calendar.demoEvents) config.calendar.events = [];
      config.calendar.demoEvents = false;
      if (!stored.ticker || stored.ticker.some(item => String(item).includes("DEMO ANNOUNCEMENTS"))) config.ticker = clone(defaults.ticker);
    }
    if ((stored.contentRevision || 1) < 3) {
      config.contentRevision = 3;
      if (config.video.source === "assets/demo-loop.webm") config.video.source = defaults.video.source;
      const replacements = {"assets/demo-gym.png":"assets/gym-stamped.png", "assets/demo-barbell.png":"assets/plates-stamped.png"};
      config.photos = config.photos.map(photo => ({...photo,src:replacements[photo.src] || photo.src,credit:/\b(?:AI|DEMO)\b/i.test(photo.credit || "") ? "" : photo.credit}));
    }
    // Apply the owner's supplied calendar once, preserving existing media and notices.
    if ((stored.contentRevision || 1) < 7) {
      config.contentRevision = 7;
      config.timeZone = defaults.timeZone;
      config.calendar.mode = defaults.calendar.mode;
      config.calendar.googleCalendar = defaults.calendar.googleCalendar;
      config.calendar.googleView = defaults.calendar.googleView;
    }
    if ((stored.contentRevision || 1) < 8) config.contentRevision = 8;
    if ((stored.contentRevision || 1) < 9) {
      config.contentRevision = 9;
      config.video = clone(defaults.video);
    }
    if ((stored.contentRevision || 1) < 10) {
      config.contentRevision = 10;
      config.photos = clone(defaults.photos);
      config.news = clone(defaults.news);
    }
    if ((stored.contentRevision || 1) < 11) {
      config.contentRevision = 11;
      config.photos = clone(defaults.photos);
      config.news = clone(defaults.news);
    }
    // Connect the owner's feed when an older display still has an empty feed field.
    if ((stored.contentRevision || 1) < 12) {
      config.contentRevision = 12;
      if (!config.calendar.feedUrl && config.calendar.googleCalendar === defaults.calendar.googleCalendar) {
        config.calendar.feedUrl = defaults.calendar.feedUrl;
        config.calendar.mode = "google";
      }
    }
    if ((stored.contentRevision || 1) < 13) config.contentRevision = 13;
  }
  delete config.demoMode;
  delete config.calendar.demoEvents;
  let activePanel = "calendar", photoIndex = -1, rotationStarted = Date.now();
  let paused = false, pausedElapsed = 0, lastDay = "", mediaSignature = "", toastTimer;
  let calendarEvents = [], saveAvailable = true;
  let calendarFrameSource = "", calendarLastReload = 0;
  let googleEvents = {signature:"",events:[],loading:false,error:"",lastSuccess:0,lastAttempt:0,truncated:false};
  let googleGeneration = 0;
  let youtubePlayer = null, youtubeApiPromise;
  let news = {signature:"",items:[],lastSuccess:0,lastAttempt:0,error:"",loading:false}, newsGeneration=0, tickerSignature="";

  function safeMediaUrl(value, embedded = false) {
    const text = String(value || "").trim();
    if (!text) return "";
    try {
      const url = new URL(text, location.href);
      if (embedded) return ["https:", "http:"].includes(url.protocol) ? url.href : "";
      return ["https:", "http:", "file:", "blob:", "data:"].includes(url.protocol) ? url.href : "";
    } catch (_) { return ""; }
  }
  function validate(candidate) {
    if (!candidate || !candidate.video || !candidate.calendar) throw new Error("Settings are incomplete.");
    if (candidate.timeZone) {
      try { new Intl.DateTimeFormat("en-CA", { timeZone: candidate.timeZone }).format(); }
      catch (_) { throw new Error("Use a valid time zone such as America/Edmonton, or leave it blank."); }
    }
    if (!["local", "youtube", "embed"].includes(candidate.video.type)) throw new Error("Choose a supported video type.");
    if (!candidate.video.source.trim()) throw new Error("Enter a video source.");
    if (candidate.video.type === "youtube" && !youtubeId(candidate.video.source)) throw new Error("Enter a YouTube video URL or an 11-character video ID.");
    if (candidate.video.type === "embed" && !safeMediaUrl(candidate.video.source, true)) throw new Error("The embed needs an http:// or https:// player URL.");
    if (candidate.video.type === "local" && !safeMediaUrl(candidate.video.source)) throw new Error("Enter a valid local video path or direct video URL.");
    if (candidate.calendar.mode === "embed" && !safeMediaUrl(candidate.calendar.embedUrl, true)) throw new Error("Enter the calendar's http:// or https:// embed URL.");
    if (!["built-in", "google", "google-embed", "embed"].includes(candidate.calendar.mode)) throw new Error("Choose a supported calendar source.");
    if (["google","google-embed"].includes(candidate.calendar.mode)) {
      candidate.calendar.googleCalendar = calendarSource.googleCalendarId(candidate.calendar.googleCalendar);
      if (!candidate.calendar.googleCalendar) throw new Error("Paste the gym's Google Calendar ID or public/embed link.");
    }
    candidate.calendar.feedUrl = candidate.calendar.feedUrl || "";
    if (candidate.calendar.mode === "google" && candidate.calendar.feedUrl) candidate.calendar.feedUrl = calendarData.feedUrl(candidate.calendar.feedUrl);
    candidate.calendar.googleView = ["AGENDA","MONTH","WEEK"].includes(candidate.calendar.googleView) ? candidate.calendar.googleView : "AGENDA";
    candidate.calendar.refreshMinutes = Math.max(1, Math.min(60, Number(candidate.calendar.refreshMinutes) || 5));
    if (!Array.isArray(candidate.photos) || candidate.photos.some(p => !safeMediaUrl(p.src))) throw new Error("Each photo needs a valid file path or URL.");
    candidate.photos.forEach(p=>{p.kind=p.kind==="ad"?"ad":"photo";p.fit=p.kind==="ad"||p.fit==="contain"?"contain":"cover";});
    candidate.news = {...defaults.news,...candidate.news};
    candidate.news.enabled = candidate.news.enabled === true;
    candidate.news.feedUrl = newsFeed.feedUrl(candidate.news.feedUrl);
    candidate.news.refreshMinutes = Math.max(5,Math.min(60,Number(candidate.news.refreshMinutes)||10));
    candidate.news.maxItems = Math.max(1,Math.min(30,Number(candidate.news.maxItems)||12));
    if (!Array.isArray(candidate.ticker) || !Array.isArray(candidate.calendar.events)) throw new Error("The announcement or event list is invalid.");
    if (!Array.isArray(candidate.calendar.notices)) candidate.calendar.notices = [];
    if (candidate.calendar.notices.length > 3) throw new Error("Use up to three scheduled notices so all the details fit on the board.");
    candidate.rotationSeconds = Math.max(5, Math.min(300, Number(candidate.rotationSeconds) || 15));
    candidate.tickerSpeed = Math.max(30, Math.min(250, Number(candidate.tickerSpeed) || 95));
    candidate.video.fit = candidate.video.fit === "contain" ? "contain" : "cover";
    candidate.timeZone = String(candidate.timeZone || "");
    return candidate;
  }
  function youtubeId(value) {
    const input = String(value).trim();
    if (/^[\w-]{11}$/.test(input)) return input;
    try {
      const u = new URL(input);
      const host = u.hostname.replace(/^www\./, "");
      let id = "";
      if (host === "youtu.be") id = u.pathname.split("/")[1];
      if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) id = u.searchParams.get("v") || u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1] || "";
      return /^[\w-]{11}$/.test(id) ? id : "";
    } catch (_) { return ""; }
  }
  try { config = validate(config); } catch (_) { config = validate(clone(defaults)); }
  const zoneOptions = () => config.timeZone ? { timeZone: config.timeZone } : {};
  function dateParts(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", { ...zoneOptions(), year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const get = type => parts.find(p => p.type === type).value;
    return { year: +get("year"), month: +get("month"), day: +get("day"), key: `${get("year")}-${get("month")}-${get("day")}` };
  }
  const dateKey = (year, month, day) => `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  function updateClock() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", { ...zoneOptions(), hour: "2-digit", minute: "2-digit", ...(config.hour12 ? {hour12:true} : {hourCycle:"h23"}) }).formatToParts(now);
    const get = type => parts.find(p => p.type === type)?.value || "";
    $("clock").textContent = `${get("hour")}:${get("minute")}`;
    $("clock").dateTime = now.toISOString();
    $("meridiem").textContent = get("dayPeriod");
    $("dateLine").textContent = new Intl.DateTimeFormat("en-US", { ...zoneOptions(), weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(now);
    const today = dateParts();
    if (today.key !== lastDay) { lastDay = today.key; renderCalendar(); }
  }
  function getEvents() {
    if (config.calendar.mode === "google") return googleEvents.events.slice();
    return config.calendar.events.slice().sort((a,b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }
  function calendarCacheKey() { return "ofa-public-events-v1:"+googleEvents.signature; }
  function refreshGoogleEvents(force = false) {
    if (config.calendar.mode !== "google") return false;
    const zone = config.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const signature = JSON.stringify([config.calendar.googleCalendar,config.calendar.feedUrl,zone]);
    if (signature !== googleEvents.signature) {
      googleGeneration++;
      googleEvents = {signature,events:[],loading:false,error:"",lastSuccess:0,lastAttempt:0,truncated:false};
      try {
        const cached = JSON.parse(localStorage.getItem(calendarCacheKey()) || "null");
        if (cached) {
          const saved = calendarData.normalize(cached,config.calendar.googleCalendar,zone);
          if (Date.now()-saved.generatedAt < 7*86400000) {googleEvents.events=saved.events;googleEvents.lastSuccess=saved.generatedAt;googleEvents.truncated=saved.truncated;}
        }
      } catch (_) { /* Ignore invalid or expired public event caches. */ }
    }
    if (!config.calendar.feedUrl || googleEvents.loading) return false;
    if (!force && googleEvents.lastAttempt && Date.now()-googleEvents.lastAttempt < config.calendar.refreshMinutes*60000) return false;
    if (navigator.onLine === false) {
      if (googleEvents.error !== "This display is offline.") {
        googleEvents.error="This display is offline.";
        queueMicrotask(()=>{if(config.calendar.mode==="google"){renderCalendar();updateCalendarStatus();}});
      }
      return false;
    }
    googleEvents.lastAttempt=Date.now();googleEvents.loading=true;googleEvents.error="";
    const generation=++googleGeneration;
    calendarData.load(config.calendar.feedUrl).then(payload=>{
      if(generation!==googleGeneration || config.calendar.mode!=="google")return;
      const data=calendarData.normalize(payload,config.calendar.googleCalendar,zone);
      googleEvents.events=data.events;googleEvents.lastSuccess=data.generatedAt;googleEvents.truncated=data.truncated;
      try {const json=JSON.stringify(payload);if(json.length<200000)localStorage.setItem(calendarCacheKey(),json);}catch(_){}
    }).catch(error=>{if(generation===googleGeneration)googleEvents.error=error.message;})
      .finally(()=>{if(generation===googleGeneration){googleEvents.loading=false;renderCalendar();updateCalendarStatus();}});
    return true;
  }
  function element(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content !== undefined) el.textContent = content;
    return el;
  }
  function renderCalendar() {
    const themedGoogle = config.calendar.mode === "google";
    if (themedGoogle) refreshGoogleEvents();
    else if (googleEvents.signature) {googleGeneration++;googleEvents={signature:"",events:[],loading:false,error:"",lastSuccess:0,lastAttempt:0,truncated:false};}
    const calendarZone = config.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const embed = calendarSource.embedUrl(config.calendar, calendarZone);
    $("builtInCalendar").hidden = Boolean(embed);
    $("calendarFrame").hidden = !embed;
    if (embed) {
      const src = safeMediaUrl(embed, true);
      if (calendarFrameSource !== src) requestCalendarReload(src);
      return;
    }
    calendarFrameSource = ""; calendarLastReload = 0;
    $("calendarFrame").removeAttribute("src");
    const host = $("builtInCalendar"); host.replaceChildren();
    const notices = themedGoogle ? [] : config.calendar.notices || [];
    host.classList.toggle("google-themed",themedGoogle);
    const today = dateParts(); calendarEvents = getEvents();
    window.BoardFourWeekCalendar.render(host,{today,events:calendarEvents,notices,formatTime:formatEventTime});
    if (themedGoogle) {
      const status=element("div","calendar-sync");
      if(!config.calendar.feedUrl){
        const setup=element("button","calendar-setup-link","Connect Google events");setup.type="button";setup.addEventListener("click",()=>{openSettings();$("calendarSettings").scrollIntoView({block:"start"});});status.append(setup);
      } else {
        let message="Google Calendar";
        if(googleEvents.lastSuccess){
          const stampOptions=googleEvents.error && Date.now()-googleEvents.lastSuccess>86400000 ? {month:"short",day:"numeric",hour:"numeric",minute:"2-digit",hour12:config.hour12} : {hour:"numeric",minute:"2-digit",hour12:config.hour12};
          const time=new Intl.DateTimeFormat("en-US",{...zoneOptions(),...stampOptions}).format(new Date(googleEvents.lastSuccess));
          message=googleEvents.error ? `Saved Google events · last update ${time}` : `Google Calendar · updated ${time}`;
        } else message=googleEvents.loading ? "Connecting to Google events…" : "Calendar update needed";
        if(googleEvents.truncated)message+=" · Event limit reached";
        status.append(element("span","",message));
      }
      host.append(status);
    }
  }
  function requestCalendarReload(src = calendarFrameSource) {
    if (!src) return false;
    calendarFrameSource = src;
    $("calendarFrame").src = src;
    calendarLastReload = Date.now();
    updateCalendarStatus();
    return true;
  }
  function maybeRefreshCalendar() {
    if(config.calendar.mode === "google") {refreshGoogleEvents();return;}
    if (!calendarFrameSource || navigator.onLine === false) return;
    if (Date.now() - calendarLastReload < config.calendar.refreshMinutes * 60000) return;
    // Wait for a photo if the calendar is in view; a paused calendar still updates.
    if (activePanel === "calendar" && config.photos.length && !paused) return;
    requestCalendarReload();
  }
  function updateCalendarStatus() {
    const status = $("calendarConnectionStatus");
    if(config.calendar.mode === "google") {
      if(!config.calendar.feedUrl){status.textContent="Theme restored. Complete the one-time event-feed setup to load Google events here.";return;}
      const last=googleEvents.lastSuccess?new Intl.DateTimeFormat("en-US",{...zoneOptions(),dateStyle:"medium",timeStyle:"short"}).format(new Date(googleEvents.lastSuccess)):"none yet";
      status.textContent=`Last successful Google data update: ${last}. ${googleEvents.loading?"Checking for updates. ":""}${googleEvents.error || ""}`;return;
    }
    if (!calendarFrameSource) { status.textContent = "Choose a calendar and save changes to connect this display."; return; }
    if (navigator.onLine === false) { status.textContent = "This display is offline. Automatic reloads resume when it reconnects."; return; }
    const time = new Intl.DateTimeFormat("en-US", {...zoneOptions(), hour:"numeric",minute:"2-digit"}).format(new Date(calendarLastReload));
    status.textContent = `Saved calendar: display reload requested at ${time}. Refresh interval: ${config.calendar.refreshMinutes} minute${config.calendar.refreshMinutes === 1 ? "" : "s"}. Access and event visibility are controlled by the calendar provider.`;
  }
  function updateCalendarFields() {
    const mode = $("calendarMode").value;
    const google=["google","google-embed"].includes(mode);
    $("googleCalendarFields").hidden = !google;
    $("googleFeedFields").hidden = mode !== "google";
    $("googleEmbedFields").hidden = mode !== "google-embed";
    $("otherCalendarFields").hidden = mode !== "embed";
    $("onlineCalendarFields").hidden = mode === "built-in";
    $("localCalendarFields").hidden = mode !== "built-in";
    $("calendarRefreshMinutes").disabled = mode === "built-in";
    $("googleCalendarInput").disabled = !google;
    $("googleFeedUrl").disabled = mode !== "google";
    $("googleCalendarView").disabled = mode !== "google-embed";
    $("calendarUrl").disabled = mode !== "embed";
    updateCalendarStatus();
  }
  function formatEventTime(value) {
    if (!value) return "ALL DAY";
    const [hour, minute] = value.split(":").map(Number);
    return config.hour12 ? `${hour%12 || 12}:${String(minute).padStart(2,"0")} ${hour<12?"AM":"PM"}` : value;
  }
  function renderPhoto(advance = false) {
    if (!config.photos.length) return;
    if (advance || photoIndex < 0) photoIndex = (photoIndex+1)%config.photos.length;
    photoIndex %= config.photos.length;
    const photo = config.photos[photoIndex];
    $("photoSlide").classList.toggle("advertisement",photo.kind==="ad");
    $("gymPhoto").style.objectFit=photo.fit;
    $("photoSlide").querySelector("figcaption").hidden=photo.kind==="ad";
    $("gymPhoto").src = safeMediaUrl(photo.src); $("gymPhoto").alt = photo.title || "Gym photo";
    $("photoTitle").textContent = photo.title || "ON THE PLATFORM";
    $("photoCaption").textContent = photo.caption || "";
    $("photoCredit").textContent = photo.credit || "";
  }
  $("gymPhoto").addEventListener("error", () => { $("photoSlide").querySelector("figcaption").hidden=false; $("photoCredit").textContent = "IMAGE UNAVAILABLE · CHECK THE PATH IN SETTINGS"; $("gymPhoto").removeAttribute("src"); });
  function showPanel(panel, reset = true, requestedPhoto = null) {
    if (panel === "photo" && !config.photos.length) panel = "calendar";
    if(panel==="photo"){
      if(Number.isInteger(requestedPhoto)){photoIndex=requestedPhoto%config.photos.length;renderPhoto();}
      else renderPhoto(true);
    }
    activePanel = panel;
    $("calendarSlide").classList.toggle("active",panel === "calendar");
    $("photoSlide").classList.toggle("active",panel === "photo");
    $("calendarSlide").setAttribute("aria-hidden",String(panel !== "calendar"));
    $("photoSlide").setAttribute("aria-hidden",String(panel !== "photo"));
    $("calendarTab").classList.toggle("active",panel === "calendar");
    $("photosTab").classList.toggle("active",panel === "photo");
    $("calendarTab").setAttribute("aria-pressed",String(panel === "calendar"));
    $("photosTab").setAttribute("aria-pressed",String(panel === "photo"));
    $("photosTab").textContent=`${mediaPanelLabel()} ${panel==="photo"?`${photoIndex+1}/`:"("}${config.photos.length}${panel==="photo"?"":")"}`;
    document.querySelectorAll(".slide-dots button").forEach((dot,i)=>{const active=i===(panel==="calendar"?0:photoIndex+1);dot.classList.toggle("active",active);dot.setAttribute("aria-pressed",String(active));});
    if (reset) { rotationStarted = Date.now(); pausedElapsed = 0; }
    updateRotation();
  }
  function updateRotation() {
    maybeRefreshCalendar();
    refreshNews();
    window.BoardFourWeekCalendar.tick({active:activePanel==="calendar",paused});
    if($("eventDialog").open)return;
    const duration = config.rotationSeconds*1000;
    const elapsed = paused ? pausedElapsed : Date.now()-rotationStarted;
    if (!paused && config.photos.length && elapsed >= duration) { showPanel(activePanel==="calendar"||photoIndex<config.photos.length-1?"photo":"calendar"); return; }
    const fraction = Math.min(1,elapsed/duration);
    $("rotationProgress").style.transform = `scaleX(${fraction})`;
    const label = $("nextSlideLabel");
    label.replaceChildren();
    if (!config.photos.length) label.textContent = "CALENDAR · NO PHOTOS SET";
    else if (paused) label.textContent = "ROTATION PAUSED";
    else { const next=activePanel==="calendar"?`AD 1 OF ${config.photos.length}`:photoIndex<config.photos.length-1?`AD ${photoIndex+2} OF ${config.photos.length}`:"CALENDAR";label.append(document.createTextNode(`${next} IN `),element("b","",Math.max(1,Math.ceil((duration-elapsed)/1000))),document.createTextNode("s")); }
  }
  function mediaPanelLabel(){return config.photos.every(p=>p.kind==="ad")?"GYM ADS":"GYM IMAGES";}
  function notify(message) { $("toast").textContent = message; $("toast").hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(()=>$("toast").hidden=true,6500); }
  function showMediaNotice(message, play = false, web = false, watch = false) { $("mediaMessage").textContent = message; $("playButton").hidden = !play; $("openWebBoard").hidden=!web; $("watchOnYoutube").hidden=!watch; $("mediaNotice").hidden = false; }
  function youtubeApi() {
    if(window.YT?.Player)return Promise.resolve(window.YT);
    if(youtubeApiPromise)return youtubeApiPromise;
    youtubeApiPromise=new Promise((resolve,reject)=>{
      const script=document.createElement("script");let timer;
      const previous=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);if(previous)previous();resolve(window.YT);};
      script.src="https://www.youtube.com/iframe_api";script.referrerPolicy="strict-origin-when-cross-origin";
      script.onerror=()=>{clearTimeout(timer);reject(new Error("Player controls unavailable"));};
      timer=setTimeout(()=>reject(new Error("Player controls timed out")),15000);document.head.append(script);
    });
    return youtubeApiPromise;
  }
  function mountVideo() {
    const signature = JSON.stringify(config.video);
    $("videoLabel").textContent = `${config.video.title || "VIDEO"}${config.video.muted ? " · MUTED" : ""}`;
    if (signature === mediaSignature) return;
    mediaSignature = signature;
    if(youtubePlayer){try{youtubePlayer.destroy();}catch(_){}youtubePlayer=null;}
    const stage = $("mediaStage"); stage.replaceChildren(); $("mediaNotice").hidden = true;
    if (config.video.type === "local") {
      const video = document.createElement("video");
      video.autoplay = true; video.loop = true; video.muted = config.video.muted; video.playsInline = true; video.controls = true;
      video.preload = "auto"; video.style.objectFit = config.video.fit;
      video.poster = "assets/gym-stamped.png";
      video.setAttribute("aria-label",config.video.title || "Gym video");
      video.src = safeMediaUrl(config.video.source);
      video.addEventListener("error",()=>showMediaNotice("Video unavailable. Check its path in Board settings. MP4 (H.264) or WebM is recommended."));
      video.addEventListener("playing",()=>$("mediaNotice").hidden=true);
      stage.append(video);
      const attempt = video.play(); if (attempt) attempt.catch(()=>{if(!video.error)showMediaNotice("Your browser needs a click to start this video.",true);});
    } else {
      const frame = document.createElement("iframe"); frame.title = "Continuous gym video";
      frame.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture"; frame.allowFullscreen = true; frame.referrerPolicy = "strict-origin-when-cross-origin";
      if (config.video.type === "youtube") {
        const id = youtubeId(config.video.source);
        $("watchOnYoutube").href=`https://www.youtube.com/watch?v=${id}`;
        if(location.protocol==="file:"){
          showMediaNotice("YouTube needs a web address. Close this file and run Start-Board.cmd in the extracted folder. It starts the board on this computer at http://127.0.0.1:8877/.",false,true,true);
          return;
        }
        const url = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
        Object.entries({autoplay:1,mute:config.video.muted?1:0,loop:1,playlist:id,playsinline:1,controls:1,rel:0,enablejsapi:1,origin:location.origin,widget_referrer:location.origin+location.pathname}).forEach(([key,value])=>url.searchParams.set(key,value));
        frame.id="youtubeVideo";
        frame.src = url.href;
        youtubeApi().then(YT=>{
          if(!frame.isConnected)return;
          const current=()=>frame.isConnected;
          youtubePlayer=new YT.Player(frame,{events:{
            onReady:event=>{if(current()){if(config.video.muted)event.target.mute();event.target.playVideo();}},
            onStateChange:event=>{if(current()&&event.data===1)$("mediaNotice").hidden=true;},
            onAutoplayBlocked:()=>{if(current())showMediaNotice("Click to start the live stream.",true,false,true);},
            onError:event=>{
              if(!current())return;
              const message=event.data===153?"YouTube could not identify this page (153). Open the board using Start-Board.cmd in a normal browser. Check that browser privacy settings allow the page referrer.":[101,150].includes(event.data)?"This video's owner does not allow embedded playback. Watch it on YouTube or choose another video in Settings.":"The YouTube stream is unavailable. Try its YouTube link or choose another video in Settings.";
              showMediaNotice(message,false,false,true);
            }
          }});
        }).catch(()=>{/* The iframe's native controls still work without the optional API. */});
      } else frame.src = safeMediaUrl(config.video.source,true);
      stage.append(frame);
    }
  }
  function renderTicker() {
    const current=config.news.enabled&&news.items.length&&Date.now()-news.lastSuccess<3600000;
    const label=config.news.enabled?(current&&news.error?"ESPN · SAVED":"ESPN SPORTS"):"GYM UPDATES";
    const pendingMessage=location.protocol==="file:"?"ESPN sports feed · Open the hosted board or Start-Board.cmd to connect.":news.error?"ESPN sports feed temporarily unavailable · Retrying automatically.":"Connecting to ESPN sports headlines…";
    const items=current?news.items:config.news.enabled?[{title:pendingMessage,link:""}]:(config.ticker.length?config.ticker:["ONE FOR ALL FITNESS · OPEN 24/7"]).map(title=>({title,link:""}));
    $("tickerSourceLabel").textContent=label;
    const track = $("tickerTrack"); track.replaceChildren();
    const group = element("div","ticker-group");
    items.forEach(item=>{const node=element(item.link?"a":"span","ticker-item",item.title);if(item.link){node.href=item.link;node.target="_blank";node.rel="noopener noreferrer";}group.append(node);});
    track.append(group);
    const duplicate = group.cloneNode(true); duplicate.setAttribute("aria-hidden","true"); track.append(duplicate);
    const updateWidth = () => {
      // Repeat a short list until each half is at least as wide as the visible strip.
      while (group.scrollWidth < $("tickerViewport").clientWidth && group.childElementCount < 100) {
        Array.from(duplicate.children).forEach(child => group.append(child.cloneNode(true)));
      }
      duplicate.replaceChildren(...Array.from(group.children).map(child=>child.cloneNode(true)));
      track.style.setProperty("--ticker-width",`${group.scrollWidth}px`);
      track.style.animationDuration = `${group.scrollWidth/config.tickerSpeed}s`;
    };
    requestAnimationFrame(updateWidth);
  }
  function refreshNews(force=false) {
    const signature=JSON.stringify(config.news);
    if(signature!==news.signature){
      newsGeneration++;news={signature,items:[],lastSuccess:0,lastAttempt:0,error:"",loading:false};
      try{const data=newsFeed.parse(JSON.parse(localStorage.getItem("ofa-rss-v1:"+config.news.feedUrl)||"null"),config.news.maxItems);if(Date.now()-data.fetchedAt<3600000&&data.fetchedAt<Date.now()+300000){news.items=data.items;news.lastSuccess=data.fetchedAt;news.error="Using saved headlines while checking for updates.";}}catch(_){}
      renderTicker();updateNewsStatus();
    }
    const displaySignature=JSON.stringify([config.news.enabled,news.items,news.lastSuccess&&Date.now()-news.lastSuccess<3600000,news.error,config.ticker,config.tickerSpeed]);
    if(displaySignature!==tickerSignature){tickerSignature=displaySignature;renderTicker();}
    if(!config.news.enabled||news.loading||(!force&&news.lastAttempt&&Date.now()-news.lastAttempt<config.news.refreshMinutes*60000))return false;
    news.lastAttempt=Date.now();news.loading=true;updateNewsStatus();
    const generation=++newsGeneration;
    newsFeed.load(config.news.feedUrl).then(payload=>{
      if(generation!==newsGeneration)return;
      const data=newsFeed.parse(payload,config.news.maxItems);
      if(data.fetchedAt>Date.now()+300000||Date.now()-data.fetchedAt>=3600000)throw new Error("The RSS update is too old. Retrying automatically.");
      news.items=data.items;news.lastSuccess=data.fetchedAt;news.error="";
      try{const json=JSON.stringify(payload);if(json.length<200000)localStorage.setItem("ofa-rss-v1:"+config.news.feedUrl,json);}catch(_){}
    }).catch(error=>{if(generation===newsGeneration)news.error=error.message;})
      .finally(()=>{if(generation===newsGeneration){news.loading=false;renderTicker();updateNewsStatus();}});
    return true;
  }
  function updateNewsStatus(){
    const last=news.lastSuccess?new Intl.DateTimeFormat("en-US",{...zoneOptions(),dateStyle:"medium",timeStyle:"short"}).format(new Date(news.lastSuccess)):"none yet";
    $("newsStatus").textContent=config.news.enabled?`Last successful RSS update: ${last}. ${news.loading?"Checking for headlines. ":""}${news.error}`:"ESPN RSS is off. Gym announcements are displayed.";
  }
  function updateNewsFields(){["newsFeedUrl","newsRefreshMinutes","newsMaxItems"].forEach(id=>$(id).disabled=!$("newsEnabled").checked);}
  function renderAll() {
    $("headline").textContent = config.headline;
    $("photosTab").disabled = !config.photos.length;
    $("photosTab").textContent=mediaPanelLabel();
    const dots=document.querySelector(".slide-dots");dots.replaceChildren();
    ["Calendar",...config.photos.map((photo,index)=>`Ad ${index+1}: ${photo.title||"Gym image"}`)].forEach((name,index)=>{const button=element("button","","");button.type="button";button.title=name;button.setAttribute("aria-label",name);button.addEventListener("click",()=>index===0?showPanel("calendar"):showPanel("photo",true,index-1));dots.append(button);});
    photoIndex = -1;
    lastDay = ""; updateClock(); mountVideo(); renderTicker(); showPanel("calendar");
  }
  function openSettings() {
    $("timeZone").value = config.timeZone;
    $("hour12").value = String(config.hour12);
    $("rotationSeconds").value = config.rotationSeconds;
    $("headlineInput").value = config.headline;
    $("videoType").value = config.video.type; $("videoSource").value = config.video.source;
    $("videoMuted").checked = config.video.muted; $("videoFit").value = config.video.fit; $("videoTitle").value = config.video.title;
    $("calendarMode").value = config.calendar.mode; $("calendarUrl").value = config.calendar.embedUrl;
    $("googleCalendarInput").value = config.calendar.googleCalendar || "";
    $("googleCalendarView").value = config.calendar.googleView;
    $("googleFeedUrl").value = config.calendar.feedUrl || "";
    $("calendarRefreshMinutes").value = config.calendar.refreshMinutes;
    $("eventsInput").value = config.calendar.events.map(e=>`${e.date} | ${e.time || ""} | ${e.title} | ${e.detail || ""}`).join("\n");
    $("noticesInput").value = (config.calendar.notices || []).map(n=>`${n.when} | ${n.title} | ${n.detail || ""}`).join("\n");
    $("photosInput").value = config.photos.map(p=>`${p.src} | ${p.title || ""} | ${p.caption || ""} | ${p.credit || ""} | ${p.fit} | ${p.kind}`).join("\n");
    $("tickerInput").value = config.ticker.join("\n"); $("tickerSpeed").value = config.tickerSpeed;
    $("newsEnabled").checked=config.news.enabled;$("newsFeedUrl").value=config.news.feedUrl;$("newsRefreshMinutes").value=config.news.refreshMinutes;$("newsMaxItems").value=config.news.maxItems;
    updateNewsFields();updateNewsStatus();
    $("settingsError").hidden = true;
    updateCalendarFields();
    $("settingsDialog").showModal();
  }
  function parseEvents(text) {
    return text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map((line,i)=>{
      const [date,time="",title="",...detail] = line.split("|").map(s=>s.trim());
      const d = new Date(`${date}T12:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==date || (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) || !title) throw new Error(`Event line ${i+1}: use YYYY-MM-DD | HH:MM | Title | Detail. Time may be blank for all-day events.`);
      return {date,time,title,detail:detail.join(" | ")};
    });
  }
  function readForm() {
    const next = clone(config);
    next.timeZone = $("timeZone").value.trim(); next.hour12 = $("hour12").value === "true";
    next.rotationSeconds = Number($("rotationSeconds").value); next.headline = $("headlineInput").value.trim();
    next.video = {type:$("videoType").value,source:$("videoSource").value.trim(),muted:$("videoMuted").checked,fit:$("videoFit").value,title:$("videoTitle").value.trim()};
    const events = parseEvents($("eventsInput").value);
    const notices = $("noticesInput").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map((line,i)=>{
      const [when,title,...detail] = line.split("|").map(s=>s.trim());
      if (!when || !title) throw new Error(`Notice line ${i+1}: use Date label | Title | Details.`);
      return {when,title,detail:detail.join(" | ")};
    });
    next.calendar = {mode:$("calendarMode").value,embedUrl:$("calendarUrl").value.trim(),googleCalendar:$("googleCalendarInput").value.trim(),feedUrl:$("googleFeedUrl").value.trim(),googleView:$("googleCalendarView").value,refreshMinutes:Number($("calendarRefreshMinutes").value),events,notices};
    next.photos = $("photosInput").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{const [src,title="",caption="",credit="",fit="cover",kind="photo"] = line.split("|").map(s=>s.trim());return {src,title,caption,credit,fit,kind};});
    next.news={enabled:$("newsEnabled").checked,feedUrl:$("newsFeedUrl").value.trim()||defaults.news.feedUrl,refreshMinutes:Number($("newsRefreshMinutes").value),maxItems:Number($("newsMaxItems").value)};
    next.ticker = $("tickerInput").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean); next.tickerSpeed = Number($("tickerSpeed").value);
    return validate(next);
  }
  function errorInSettings(error) { $("settingsError").textContent = error.message; $("settingsError").hidden = false; $("settingsError").scrollIntoView({block:"nearest"}); }
  $("settingsForm").addEventListener("submit",event=>{
    event.preventDefault();
    try {
      config = readForm();
      try {localStorage.setItem(STORAGE_KEY,JSON.stringify(config));saveAvailable = true;} catch (_) {saveAvailable = false;}
      renderAll(); $("settingsDialog").close();
      notify(saveAvailable ? "Settings saved on this browser. Download settings.js for a portable backup." : "Applied for this session. Browser storage is unavailable; download settings.js to keep these changes.");
    } catch(error) { errorInSettings(error); }
  });
  $("exportSettings").addEventListener("click",()=>{
    try {
      const candidate = readForm();
      const blob = new Blob([`/* One For All Fitness — exported board settings. Replace the supplied settings.js with this file. */\nwindow.BOARD_CONFIG = ${JSON.stringify(candidate,null,2)};\n`],{type:"text/javascript;charset=utf-8"});
      const url = URL.createObjectURL(blob), link = document.createElement("a");link.href=url;link.download="settings.js";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error) { errorInSettings(error); }
  });
  $("resetSettings").addEventListener("click",()=>{config=clone(defaults);try{localStorage.removeItem(STORAGE_KEY);}catch(_){}renderAll();$("settingsDialog").close();notify("Restored the supplied settings.js defaults.");});
  $("settingsButton").addEventListener("click",openSettings);
  $("calendarMode").addEventListener("change",updateCalendarFields);
  $("newsEnabled").addEventListener("change",updateNewsFields);
  $("refreshNews").addEventListener("click",()=>{if(!config.news.enabled)notify("Enable RSS and save changes first.");else refreshNews(true);});
  $("closeEventDetails").addEventListener("click",()=>$("eventDialog").close());
  $("eventDialog").addEventListener("close",()=>{rotationStarted=Date.now();pausedElapsed=0;});
  $("reloadCalendar").addEventListener("click",()=>{
    if(config.calendar.mode==="google"){
      if(!config.calendar.feedUrl)notify("Complete the event-feed setup and save its URL first.");
      else{refreshGoogleEvents(true);renderCalendar();notify("Checking for Google event updates. The video continues playing.");}
      return;
    }
    if (!requestCalendarReload()) notify("Choose an online calendar and save changes first.");
    else { showPanel("calendar"); notify("Calendar reload requested. The video continues playing."); }
  });
  $("closeSettings").addEventListener("click",()=>$("settingsDialog").close());
  $("calendarTab").addEventListener("click",()=>showPanel("calendar"));
  $("photosTab").addEventListener("click",()=>showPanel("photo"));
  $("pauseRotation").addEventListener("click",()=>{
    if (paused) rotationStarted = Date.now()-pausedElapsed; else pausedElapsed = Date.now()-rotationStarted;
    paused = !paused;
    $("pauseRotation").textContent = paused ? "▶" : "Ⅱ";
    $("pauseRotation").setAttribute("aria-label",paused?"Resume right panel rotation":"Pause right panel rotation");updateRotation();
  });
  $("playButton").addEventListener("click",()=>{if(youtubePlayer){youtubePlayer.playVideo();return;}const video=$("mediaStage").querySelector("video");if(video)video.play().catch(()=>showMediaNotice("This video cannot play. Check the file path and format in settings."));});
  async function fullscreen() {
    try {if (document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch (_) {notify("Fullscreen is unavailable here. Open the board in a browser and use F11.");}
  }
  $("fullscreenButton").addEventListener("click",fullscreen);
  document.addEventListener("fullscreenchange",()=>$("fullscreenButton").setAttribute("aria-label",document.fullscreenElement?"Exit fullscreen":"Enter fullscreen"));
  document.addEventListener("keydown",event=>{
    if (event.ctrlKey || event.altKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || $("settingsDialog").open || $("eventDialog").open) return;
    if (event.key.toLowerCase()==="s") openSettings();
    if (event.key.toLowerCase()==="f") fullscreen();
  });
  window.addEventListener("resize",renderTicker);
  window.addEventListener("online",()=>{if(config.calendar.mode==="google")refreshGoogleEvents(true);else maybeRefreshCalendar();refreshNews(true);updateCalendarStatus();});
  window.addEventListener("offline",updateCalendarStatus);
  renderAll(); setInterval(updateClock,1000); setInterval(updateRotation,200);
  if (new URLSearchParams(location.search).get("settings") === "calendar") {
    openSettings(); requestAnimationFrame(()=>$("calendarSettings").scrollIntoView({block:"start"}));
  }
})();
