# Roster Room — Shift Roster Planner

A weekly browser-based rota for small cafés, shops and small teams where a spreadsheet hides staffing gaps and double-booked workers. [OSHA's guidance on long and irregular shifts](https://www.osha.gov/worker-fatigue/prevention) highlights the importance of workload, staffing and rest opportunities. This tool makes these operational constraints visible. It is not a labour-law compliance or payroll tool.

## Run locally
```sh
python3 -m http.server 8000
# open http://localhost:8000
npm test
```

Also works on GitHub Pages. No dependencies, account, API, build step or external assets. Demo data is explicitly optional.

## Workflow
1. Choose the week (dates snap to Monday), opening hours, open days, minimum staff, maximum weekly hours and minimum rest between calendar days.
2. Add team nicknames. Assign same-day shifts, role notes and optional edits. The board updates immediately.
3. Review exact contiguous understaffed intervals, double bookings, shifts outside opening hours, weekly hour limits and minimum inter-day rest warnings.
4. Print the compact week or download CSV with dates and hours.

The roster and settings persist in browser localStorage. The week date labels the current single roster, rather than storing multiple overlapping schedules. Everything is local; use nicknames and export only what you intend to share. Loading a sample or clearing shifts requires confirmation when data would be replaced.

## How it works
The coverage engine splits each open day at shift start/end boundaries and counts **distinct** people covering every segment. This avoids falsely counting double-booked shifts as extra coverage. Overlaps within each worker are independently flagged. Scheduled total hours sum the shift lengths (warnings flag overlaps requiring correction); minimum rest compares the last ending shift of a day against next scheduled day's first shift. The app's user-defined limits are planning preferences. Same-day shifts only, with weekly limits spanning Monday through Sunday; scheduled hours do not subtract breaks. No payroll, compliance, staff availability, or adjacent-week data is inferred.

## Tests
Node's test runner checks exact uncovered intervals, duplicate worker counting, overlap and rest warnings, invalid input and hour limits. Standard HTML5 controls are keyboard operable; board cards preserve visual contrast and print styles.

## Live application

[Open the web app](https://moizwani1.github.io/shift-roster-planner/).

## Interface preview

![Desktop application preview](screenshots/desktop.png)

## Interface credits

The updated calendar-first workspace uses two scoped, adapted MIT-licensed Uiverse.io UI components. See [Third-party notices](THIRD_PARTY_NOTICES.md) for exact element and source links, author copyright and license.
