# Test report

12 December 2026 · Node.js 22.17.0 · PostgreSQL 17 · macOS

## API integration tests

`npm test` completed in 909 ms with 9 passed, 0 failed and 0 skipped.

| Scenario | Result |
| --- | --- |
| Registration, duplicate email and role assignment | Pass |
| Password verification and protected routes | Pass |
| Admin permissions, edits, seat additions and deletion | Pass |
| Duplicate event codes on create and update | Pass |
| Upcoming events and combined search filters | Pass |
| Invalid quantities, insufficient seats and past events | Pass |
| Stored prices, booking ownership and simultaneous cancellations | Pass |
| Two concurrent booking requests competing for one seat | Pass |
| Cancellation after the start time | Pass |

## Browser check

A temporary Playwright test ran against the local React app and Express API using an isolated PostgreSQL schema. The final Chromium run passed in 9.4 seconds. The browser runner was used only for verification.

- At 375 × 812, the event list fit the viewport. Searching for Comedy returned one event. Two tickets cost ₹998 and reduced availability from 23 to 21.
- At desktop width the confirmed booking appeared in My bookings. Cancelling it restored availability to 23.
- An admin created an event with 10 seats, added 7, changed the venue and deleted the event.

## Build

`npm run build` passed the TypeScript check and Vite production build. The development server also returned HTTP 200 and nine upcoming events for the seeded attendee.
