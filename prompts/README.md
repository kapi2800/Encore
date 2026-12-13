# Encore practice prompts

These sample questions were generated for review after submission. The original AI conversation history is separate.

## General development

1. Can you explain how database transactions work with a simple example?
2. What happens if two people try booking same seat at once?
3. Is there any better way to structure these API routes?
4. I am a little confused about when to use middleware, can you explain?
5. What edge cases am I missing here?
6. How do I test this without manually calling every API?
7. Can you explain this error in simple words?

## Database and booking rules

1. Why did we choose PostgreSQL for this project?
2. How does Drizzle handle database migrations
3. What happens if two users book the last ticket simultaneously?
4. How does row-level locking prevent overbooking
5. Why do we need a transaction while cancelling a booking?
6. What happens if someone cancels the same booking twice?
7. How are admin and regular user permissions handled
8. Why store the ticket price separately in boookings
9. What happens if an admin changes the price during checkout?
10. How does the application prevent booking past events?
11. Why restrict deletion of events with existing bookings?

## Authentication and access

1. How does JWT authentication work in this application?
2. What happens when a user's token expires
3. How are passwords stored in the database?

## Event search and booking experience

1. How does event filtering work with multiple conditions?
2. What happens when the available seats change during booking?
3. How does the frontend handle API failures
4. Why are ticket quantities restricted to whole numbers?

## Testing

1. How are database tests isolated from application data....
2. What does the test coverage report actually measure
3. Why use Supertest for API testing..!

## Scaling and deployment

1. How would you prevent duplicate bookings from network retries?
2. How would you handle thousands of simultaneous booking requests?
3. Why are demo accounts disabled in production.
4. What would you improve if you had another week?
