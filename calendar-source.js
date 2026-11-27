/* Public calendar display only. Editing and staff sign-in happen in Google Calendar. */
(() => {
  "use strict";
  function googleCalendarId(value) {
    let input = String(value || "").trim();
    if (!input) return "";
    if (input.startsWith("<")) {
      const doc = new DOMParser().parseFromString(input, "text/html");
      input = doc.querySelector("iframe")?.getAttribute("src") || "";
    }
    if (/^https?:\/\//i.test(input)) {
      const url = new URL(input);
      const host = url.hostname.toLowerCase();
      if (url.protocol !== "https:" || !["calendar.google.com", "www.google.com", "google.com"].includes(host) || !url.pathname.startsWith("/calendar")) throw new Error("Use the gym's Google Calendar link or calendar ID.");
      input = url.searchParams.get("src") || url.searchParams.get("cid") || "";
      if (input && !input.includes("@")) {
        try {
          const base64 = input.replace(/ /g,"+").replace(/-/g,"+").replace(/_/g,"/");
          input = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4,"="));
        } catch (_) { throw new Error("This Google link does not contain a usable calendar ID. Copy Calendar ID from Integrate calendar."); }
      }
    }
    if (!/^[^\s<>"'&?=\x00-\x1f]+@[^\s<>"'&?=\x00-\x1f]+$/.test(input) || input.length > 1024) throw new Error("Paste Calendar ID, Public URL, or the embed code from Google Calendar's Integrate calendar settings.");
    return input;
  }
  function embedUrl(calendar, timeZone) {
    if (calendar.mode !== "google-embed") return calendar.mode === "embed" ? calendar.embedUrl : "";
    const id = googleCalendarId(calendar.googleCalendar);
    if (!id) return "";
    const url = new URL("https://calendar.google.com/calendar/embed");
    const parameters = {
      src: id, mode: ["MONTH","WEEK","AGENDA"].includes(calendar.googleView) ? calendar.googleView : "AGENDA",
      showTitle: "0", showPrint: "0", showTabs: "0", showCalendars: "0", showTz: "0", showNav: "1"
    };
    if (timeZone) parameters.ctz = timeZone;
    Object.entries(parameters).forEach(([key, val]) => url.searchParams.set(key, val));
    return url.href;
  }
  window.BoardCalendarSource = Object.freeze({ googleCalendarId, embedUrl });
})();
