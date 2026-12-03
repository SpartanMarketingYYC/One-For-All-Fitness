ONE FOR ALL FITNESS — GITHUB PAGES BOARD v13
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

CURRENT WEEK + NEXT THREE WEEKS
The calendar shows 28 days: the current Monday–Sunday week and the following
three weeks. It advances automatically as the week changes, using the selected
gym time zone. A date-range heading and month labels make month/year boundaries
clear. Today is red; the current week is highlighted.
Each date has an event marker and a + count for additional events. A large notes
area below the grid shows the selected event's date, time, title, location and
notes automatically, so reading the notes does not require clicking the TV.
Text scales with the actual calendar panel: approximately 20px notes at 1080p
and 41px notes at 4K in the standard landscape layout. The calendar receives
slightly more horizontal space while the uninterrupted video stays on the left.
Long notes are split into readable pages. Every seven seconds the notes advance
to the next page, then the next event. Notes pause during ads and resume where
they left off when the calendar returns. The 15-second four-view rotation stays
in place. Pause rotation pauses automatic notes, too. Previous/Next browse the
notes manually; Full details or clicking an event opens the full text.
Paragraph breaks are preserved; event descriptions support up to 10,000
characters. The old 600-character description limit has been removed.
At compact landscape sizes the grid uses event markers so the notes stay large.
Phone layouts provide more calendar height and remain vertically scrollable.
The compact GYM OPEN badge always says 24/7. The clock uses America/Edmonton
internally without a city label next to it.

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
The supplied event-feed date window covers the complete four-week grid.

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


V12 CONNECTION UPDATE
The calendar feed is preconfigured. Displays with v11 or older settings and an
empty feed field automatically receive it while keeping other preferences.
Existing nonempty feed URLs are preserved. No further Apps Script deployment
is needed. The included guide is available for future maintenance.
To update an existing GitHub upload, replace index.html, board.js, settings.js,
README.txt, staff.html and themed-calendar-setup.html from the Update ZIP.
Keep all existing assets and other JavaScript files. Refresh with Ctrl+F5.
The separate full GitHub ZIP includes every website file and asset.


V13 READABILITY UPDATE
Upload all nine replacement files from One-For-All-Fitness-Readability-Update-v13.zip
to the root of the existing GitHub repository. Keep the assets folder and other
files. After GitHub publishes the changes, refresh the board with Ctrl+F5.
Existing calendar feed, video, ads, ticker and browser preferences are retained.
The full GitHub v13 ZIP is also available for a fresh upload.

