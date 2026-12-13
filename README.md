# Encore

Encore lets people find upcoming events, book tickets and cancel their own reservations before an event starts. Admins can create, edit and delete events and add seats.

The React app uses Vite and Tailwind. The Express API uses TypeScript, Drizzle and PostgreSQL. Both run from the same project.

![Upcoming events](screenshots/discover.jpg)

## Run locally

Use Node.js 22.17 or newer, npm and Docker Compose. Start Docker first.

```sh
npm ci
cp .env.example .env
openssl rand -hex 32
```

Paste the generated string into `JWT_SECRET` in `.env`. The default database URL connects to the PostgreSQL container on port 5438. To use an existing PostgreSQL database, set `DATABASE_URL` and skip the Docker command.

```sh
docker compose up -d --wait
npm run db:migrate
npm run db:seed
npm run dev
```

Open [Encore](http://localhost:5173). Vite forwards API requests to port 3000. The seed command adds nine events and two local demo accounts. Running it again schedules fresh dates for expired demo shows while preserving earlier bookings.

| Role | Email | Password |
| --- | --- | --- |
| Attendee | user@example.com | encore123 |
| Admin | admin@example.com | encore123 |

The development sign-in screen also has demo buttons. New registrations always create attendee accounts. Use the menu under your name to sign out.

For a single local server, stop the development process, run `npm run build`, then `npm start` and open [port 3000](http://127.0.0.1:3000). Stop the database with `docker compose down`. The named volume keeps the data.

## Booking rules

- Event codes are trimmed, converted to uppercase and unique in PostgreSQL.
- Search combines name, venue, category, date and price filters. Times display in the browser's timezone. Prices are in Indian rupees.
- A booking locks the event row while checking availability, deducting seats and recording the total. The app asks you to review a changed price before booking. Later price changes preserve the original booking total.
- Each event supports up to 1,000,000 seats including reservations and a maximum ticket price of ₹99,99,999.99.
- Cancellation locks the booking and event together. Only the owner can cancel a confirmed booking before the start time. The same transaction returns the tickets.
- Events with booking history are protected from deletion. Use **Add seats** to increase availability independently of editing event details.

## Tests

Run `npm test` with PostgreSQL running. The API suite applies the migrations in a temporary schema, exercises the Express routes with Supertest and drops the schema when finished. The database user needs permission to create schemas.

[View the test report](TEST-REPORT.md)

## Screenshots

[Sign in](screenshots/login.jpg) · [Mobile discovery](screenshots/mobile.jpg) · [Choose tickets](screenshots/tickets.jpg) · [My bookings](screenshots/bookings.jpg) · [Manage events](screenshots/manage.jpg)

Demo photography comes from Unsplash. [Festival](https://images.unsplash.com/photo-1516450360452-9312f5e86fc7) · [Comedy](https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4) · [Running](https://images.unsplash.com/photo-1552674605-db6ffd4facb5) · [Conference](https://images.unsplash.com/photo-1540575467063-178a50c2df87) · [DJ](https://images.unsplash.com/photo-1470225620780-dba8ba36b745) · [Theatre](https://images.unsplash.com/photo-1503095396549-807759245b35) · [Food](https://images.unsplash.com/photo-1504674900247-0877df9cc836) · [Basketball](https://images.unsplash.com/photo-1546519638-68e109498ffc) · [Concert](https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3)

## My AI Usage

I used OpenAI Codex to read the assessment and build the application. I chose PostgreSQL with Drizzle and asked for a minimal implementation. Codex wrote the API tests, migrations, Express routes, React screens, local setup and documentation. It ran the test suite and checked the attendee and admin flows in a headless browser.

AI assistance sped up the setup and made it practical to check concurrency early. The most useful checks were two people requesting the last seat and a user cancelling twice at the same time. Both cases require checking the database state after the requests finish. Browser testing also exposed a search reset after booking, which Codex corrected and retested.
