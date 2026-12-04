ONE FOR ALL FITNESS — GITHUB PAGES BOARD v16
============================================

UPLOAD TO GITHUB
This GitHub Pages package contains only website files. Upload EVERYTHING in
the extracted folder, including the assets folder. Keep the folder structure.

index.html must be at the top level of the repository, beside assets:
  index.html
  board.css
  board.js
  settings.js
  calendar-source.js
  calendar-data.js
  four-week-calendar.js
  news-feed.js
  staff.html
  themed-calendar-setup.html
  google-calendar-feed.gs
  google-feed-manifest.json
  .nojekyll
  README.txt
  assets/

Upload the CONTENTS of the extracted folder, not the ZIP file itself and not
an extra outer folder. The assets folder must stay named assets, in lowercase.
The .nojekyll file may be hidden in Windows Explorer; the site also uses only
ordinary filenames, so an omitted .nojekyll does not change its file links.

GITHUB PAGES SETUP
1. Create or open your GitHub repository. GitHub Free supports Pages for public
   repositories. The supplied board files contain no passwords or API keys.
2. On the Code tab, choose Add file > Upload files. Drag all extracted website
   files and the assets folder into the upload area, then commit the changes.
3. Open Settings > Pages.
4. Under Build and deployment, choose Deploy from a branch.
5. Choose main and /(root), then Save. Use your actual branch if named differently.
6. Open the website link shown on the Pages settings screen. Changes can take
   several minutes to publish. Use Ctrl+F5 on the board after replacing files.
7. Use the published https://...github.io/.../ address on the gym display,
   rather than double-clicking the downloaded index.html.

GitHub instructions:
https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

There is no npm installation, build command, separate RSS service or API key.
The GitHub-only package omits Start-Board.cmd and the local server files.
If using the separate full download locally, run its Start-Board.cmd with
Node.js 18+ or Python 3 installed and leave the server window open.

ALL THREE ADS + CALENDAR
The right panel now cycles through exactly four views:
  Calendar > 100% RAW meets ad > Monthly newsletter ad > RAW competition ad
Then it returns to the calendar. Each view lasts 15 seconds by default.
The ad tab shows 1/3, 2/3 or 3/3. Four clickable indicators select any view.
The three supplied ads are included unchanged and display in full, without
caption or gradient overlays covering their artwork.
Pause affects only the right-side rotation. The video remains mounted.

THIS WEEK + NEXT WEEK
The calendar shows 14 days: the current Monday–Sunday week and the next week.
It advances automatically as the week changes, using the selected
gym time zone. A date-range heading and month labels make month/year boundaries
clear. Today is red; the current week is highlighted.
Each event's title, location and notes appear inside its date box. The two-week
grid fills the remaining calendar panel below a compact date-range heading.
The separate red notes panel and on-screen Google update timestamp are removed.
Google connection status and update times remain available in Settings.
Event text now takes the largest fitting size from each date box's actual width
AND height, rather than a capped 14–18px range. Titles wrap;
notes keep their paragraph breaks. Text grows on larger displays. If a long
description cannot fit at a readable size, its text continues automatically in
the SAME date box, every seven seconds. Multiple events on one date cycle in
that box as well. A + count opens all events on the date. Clicking an event
opens its full details. No separate banner or notes-placeholder text is shown.
Text progression pauses during ads or while rotation is paused, then resumes.
The normal 15-second calendar/three-ad cycle and uninterrupted video continue.
The compact GYM OPEN badge says 24/7. The clock uses America/Edmonton internally
without a city label next to it.

ESPN SPORTS TICKER — NOW WORKS ON STATIC HOSTING
The ticker reads https://www.espn.com/espn/rss/news directly in the browser,
using the publisher's cross-origin permission. A real browser test loaded
12 ESPN headlines without any local or hosted RSS server endpoint.
The previous version required /api/espn, which is unavailable on GitHub Pages.
That requirement has been removed. No third-party RSS proxy is used.

ESPN mode stays ESPN mode. If a request fails, saved headlines up to one hour
old are labelled ESPN · SAVED. When no recent headlines exist, an ESPN connection
message appears and the board retries automatically. Gym announcements do not
replace ESPN headlines unless Use ESPN RSS headlines is explicitly switched off.
Settings > Scrolling ticker shows the last successful update and any error.
Refresh headlines now uses the saved settings. The normal interval is 10 minutes.
An internet connection is required, and future ESPN access policies may change.

EXISTING BROWSER SETTINGS
The v11 update installs all three supplied ads and enables ESPN for v10 or older
settings. The calendar feed connection, chosen video and gym announcements are
preserved. Browser settings from file:// do not transfer to a github.io address.
You can export Download settings.js from the old page, replace settings.js before
uploading, then use Restore supplied defaults on the new page if needed.
Press S or click the gear to edit settings. Settings save on this browser only.
Download settings.js creates a portable backup, including unsaved form edits.
To distribute changes to all displays, update settings.js in the repository;
each display with browser overrides must restore supplied defaults to use it.

GOOGLE CALENDAR CONNECTED
Calendar ID: oneforallfitnessyyc@gmail.com.
The supplied settings now include the owner-deployed public event-feed URL.
The live feed was verified on November 27, 2026. It includes END OF BLACK FRIDAY PROMO on December 1, 2026.
Staff edit events in Google Calendar on their devices. The board checks every
five minutes without reloading the video. staff.html explains daily editing.
The feed exports public details only and excludes private/confidential events.
It never edits Google Calendar. Failed refreshes retain a saved update, labelled
with its time; startup ignores calendar snapshots older than seven days.
The supplied event-feed date window covers the complete two-week grid.

Local calendar mode keeps the supplied challenge, meet-month and newsletter
notices accessible through Scheduled gym notices. No specific meet dates or
year have been invented. Local dated events use:
  YYYY-MM-DD | HH:MM | Title | Description
Leave the time blank for all-day events. Local events are not uploaded to Google.

YOUTUBE / ERROR 153
The configured stream is https://www.youtube.com/watch?v=5vfaDsMhCF4.
It starts muted. Use the player's controls to unmute. GitHub Pages provides the
web address and actual HTTP referrer YouTube requires. Double-clicking index.html
uses file:// and shows a launch instruction instead of loading a failing iframe.
If error 153 persists on the hosted address, check browser privacy/extensions
that remove the referrer. Errors 101/150 mean the owner disallows embedding.
Live YouTube playback and broadcaster embedding permissions remain unverified.
Official error definitions: https://developers.google.com/youtube/iframe_api_reference

DISPLAY / ASSETS
Designed for 1920x1080 at 100% zoom; adapts to smaller landscape screens and
stacks on phones. F: fullscreen. S: settings. Escape: close event details.
The supplied transparent chrome/red logo sits on cracked stone. All three
promotional images are unmodified. No AI/demo badges are displayed.
Optional local media remains in assets for the local/direct-video settings.
The silent training-loop.webm is a gym-image motion loop, not filmed training.





V16 TWO-WEEK UPDATE
Upload all SIX files from One-For-All-Fitness-Two-Week-v16.zip to the root of
the existing GitHub repository, replacing files with matching names.
After GitHub publishes the update, refresh with Ctrl+F5. Settings shows Board v16.
The layout has two rows (14 dates), giving each date roughly twice the height.
The promo title measured about 32px at 1080p, compared with 20px in the four-week
view. Your Google feed, video, three ads, ESPN ticker and images carry over.
Keep the provided filenames, including four-week-calendar.js; that file now
renders the two-week view. No Google Apps Script redeployment is needed.
The full GitHub v16 ZIP is available for a fresh upload.


