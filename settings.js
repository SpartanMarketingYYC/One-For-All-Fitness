/* ONE FOR ALL FITNESS — EASY SETTINGS
 * Edit this file in any text editor, or press S on the board for the settings panel.
 * Browser-saved settings override this file. Use "Restore supplied defaults" to reload it.
 * Logo, 24/7 status and scheduled notices are supplied gym content.
 * No installation, build process, API key, or internet is needed for local playback.
 */
window.BOARD_CONFIG = {
  contentRevision: 14,
  timeZone: "America/Edmonton",  // Clock and calendar use the supplied time zone
  hour12: true,
  rotationSeconds: 15,
  headline: "STRONGER TOGETHER.",
  video: {
    type: "youtube",             // "local", "youtube", or "embed"
    source: "https://www.youtube.com/watch?v=5vfaDsMhCF4",
    muted: true,
    fit: "cover",               // "contain" preserves the entire picture
    title: "CBC NEWS LIVE"
  },
  calendar: {
    mode: "google",              // Staff manage this calendar in Google Calendar
    googleCalendar: "oneforallfitnessyyc@gmail.com",
    feedUrl: "https://script.google.com/macros/s/AKfycbxGQIR-7IcTU06faRQtL1Ur3WaUwr05cTvIy3XPvH7zu_na2zFA2TrBHrfg2DA38rky/exec", // Connected public gym event feed
    googleView: "AGENDA",        // Standard Google widget only: "AGENDA", "MONTH", or "WEEK"
    refreshMinutes: 5,            // Reload only the calendar; the video continues
    embedUrl: "",
    events: [],                  // Exact dated events, if supplied later
    // Date labels are shown as supplied. No year or exact meet day was supplied.
    notices: [
      { when: "JAN 15 – MAR 15", title: "Biggest Loser Challenge", detail: "Weigh-ins at both gyms. Winner gets 3 months free, second gets 1 month, plus prizes for runners-up. Free entry with the New Year offer." },
      { when: "FEB · JUL · SEP", title: "100% RAW Powerlifting meets", detail: "Strict curl, squat, bench and deadlift. All experience levels, your own weight and age class." },
      { when: "EVERY MONTH", title: "One For All Monthly", detail: "Our newsletter with the promo of the month, a local business spotlight and what's on." }
    ]
  },
  photos: [
    { src: "assets/ad-raw-meets.png", title: "100% RAW Powerlifting Meets", caption: "", credit: "", fit: "contain", kind: "ad" },
    { src: "assets/ad-monthly-newsletter.png", title: "One For All Monthly Fitness Newsletter", caption: "", credit: "", fit: "contain", kind: "ad" },
    { src: "assets/ad-raw-promo.png", title: "RAW Powerlifting Competition Promo", caption: "", credit: "", fit: "contain", kind: "ad" }
  ],
  news: {
    enabled: true,
    feedUrl: "https://www.espn.com/espn/rss/news",
    refreshMinutes: 10,
    maxItems: 12
  },
  ticker: [
    "JAN 15 – MAR 15 · Biggest Loser Challenge · Weigh-ins at both gyms · Free entry with the New Year offer",
    "FEB · JUL · SEP · 100% RAW Powerlifting meets · All experience levels, your own weight and age class",
    "EVERY MONTH · One For All Monthly · Promo of the month, a local business spotlight and what's on"
  ],
  tickerSpeed: 95
};
