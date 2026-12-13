# Encore

Find upcoming events by name, venue, category, date or price. Choose a ticket count, check the total in rupees and confirm. You can cancel your own tickets in **My bookings** until the event starts. Admins can create, edit and delete events and add seats.

The React app uses Vite and Tailwind. The Express API uses TypeScript, Drizzle and PostgreSQL. Both run from the same project.

![Upcoming events](screenshots/discover.jpg)

## Run locally

Start Docker and run these commands from the project root. The project was tested with Node.js 22.17, npm and Docker Compose.

```sh
npm ci
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Replace the `JWT_SECRET` placeholder in `.env` with the printed value. The default `DATABASE_URL` connects to PostgreSQL on port 5438. For an existing database, update that URL and skip Docker.

```sh
docker compose up -d --wait
npm run db:migrate
npm run db:seed
npm run dev
```

`npm run dev` starts [Encore on port 5173](http://localhost:5173) and the API on port 3000. The seed adds nine events and two local accounts.

| Role | Email | Password |
| --- | --- | --- |
| Attendee | user@example.com | encore123 |
| Admin | admin@example.com | encore123 |

The development sign-in screen also has demo buttons. New registrations always create attendee accounts. Use the menu under your name to sign out.

For a single local server, stop the development process, run `npm run build`, then `npm start` and open [port 3000](http://127.0.0.1:3000). Stop the database with `docker compose down`. The named volume keeps the data.

## Deploy

Use one Node.js 22 web service and a fresh PostgreSQL database. Set `NODE_ENV=production`, `HOST=0.0.0.0`, the provider's `DATABASE_URL` and a new random `JWT_SECRET`. The server reads `PORT` from the host.

- Build with `npm ci --include=dev && npm run build`.
- Run `npm run db:migrate` with dev dependencies installed before starting the service.
- Start with `npm start`. Check that `/` loads over HTTPS.
- Optionally run `npm run db:seed` once in production for sample events. It skips demo accounts. Register your own account, set its role to `admin` in the users table, then sign in again.

## Booking rules

- Event codes are trimmed, converted to uppercase and unique in PostgreSQL.
- Event times use your browser’s time zone.
- A booking locks the event row while checking availability, deducting seats and recording the total. The app asks you to review a changed price before booking. Later price changes preserve the original booking total.
- Each event supports up to 1,000,000 seats including reservations and a maximum ticket price of ₹99,99,999.99.
- Cancellation locks the booking and event together. Only the owner can cancel a confirmed booking before the start time. The same transaction returns the tickets.
- Events with booking history are protected from deletion. Use **Add seats** to increase availability independently of editing event details.

## Tests

With PostgreSQL running, use `npm test` for the 15 API tests or `npm run coverage` for coverage. Supertest exercises the Express routes against a temporary schema. The database user needs permission to create schemas.

[View the test report](TEST-REPORT.md)

## Screenshots

[Sign in](screenshots/login.jpg) · [Mobile discovery](screenshots/mobile.jpg) · [Choose tickets](screenshots/tickets.jpg) · [My bookings](screenshots/bookings.jpg) · [Manage events](screenshots/manage.jpg)

Demo photography comes from Unsplash. [Festival](https://images.unsplash.com/photo-1516450360452-9312f5e86fc7) · [Comedy](https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4) · [Running](https://images.unsplash.com/photo-1552674605-db6ffd4facb5) · [Conference](https://images.unsplash.com/photo-1540575467063-178a50c2df87) · [DJ](https://images.unsplash.com/photo-1470225620780-dba8ba36b745) · [Theatre](https://images.unsplash.com/photo-1503095396549-807759245b35) · [Food](https://images.unsplash.com/photo-1504674900247-0877df9cc836) · [Basketball](https://images.unsplash.com/photo-1546519638-68e109498ffc) · [Concert](https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3)

## My AI Usage

I used OpenAI Codex throughout this assessment. I chose PostgreSQL with Drizzle and asked Codex to keep the code simple. Codex helped build the application, database migrations, tests and documentation.

I also used Intent and Impeccable during the UI review, and Doc Co-authoring for the README. After the initial tests passed, a further review identified a case where an admin could change an event price while a user was confirming a booking. Codex added a test and updated the booking flow to ask the user to review the new price.

The prompts/README.md file contains questions during my project.
