# Sherdog's Used Car Dealership

**Live site:** _add your Render URL here_

## Project Description

Sherdog's Used Car Dealership is a server-side rendered web application for a used car lot. It is built for three groups of people:

- **Shoppers** who want to browse the inventory by category, look at a vehicle's photos, specs and price, read what other customers think, and contact the dealership.
- **Customers with an account** who can review vehicles and submit service requests (oil change, inspection, and so on) and follow each request's progress.
- **Dealership staff** (employees and the owner) who keep the inventory up to date, answer customers, and manage service work.

### Features

- Home page with featured vehicles and category links
- Inventory page with a category filter, and a detail page for every vehicle (images, specs, price, availability, reviews)
- Sign up, log in, and log out with session-based authentication
- Customers can write, edit, and delete their own vehicle reviews
- Service request workflow: **Submitted → In Progress → Completed** (or Cancelled), with a status history customers can see and internal notes employees can add
- Contact form that saves messages to the database for staff to read
- Employee dashboard: edit vehicles (price, description, availability), moderate reviews, manage service requests, read contact messages
- Owner dashboard: everything employees can do, plus add and delete vehicles, manage vehicle images, manage categories, and change user roles

### Tech Stack

- Node.js and Express 5 (ESM modules throughout)
- EJS templates with shared layout partials
- PostgreSQL (`pg` with parameterized queries)
- `express-session` with sessions stored in PostgreSQL, passwords hashed with `bcrypt`
- Deployed on Render with a connected PostgreSQL database

## Database Schema

![Entity relationship diagram](docs/erd.png)

| Table | Purpose |
| --- | --- |
| `users` | Accounts: name, unique email, bcrypt password hash, and `role` (`customer`, `employee`, or `admin`) |
| `categories` | Vehicle categories (Trucks, Vans, Cars, SUVs, and any the owner adds) |
| `vehicles` | Inventory: make, model, year, price, mileage, description, availability. Belongs to one category |
| `vehicle_images` | One-to-many images for a vehicle, with one marked primary |
| `reviews` | A user's 1-5 rating and comment on a vehicle |
| `service_requests` | A customer's service request, optionally for a specific vehicle, with its current status |
| `service_request_history` | One row for every status a request has had, with who changed it and when |
| `service_request_notes` | Internal notes employees add to a request |
| `contact_messages` | Messages sent from the contact form, with a read/unread flag |
| `session` | Login sessions (managed by the app, no relationships) |

### Relationships and delete behavior

| Relationship | When the parent row is deleted |
| --- | --- |
| `vehicles.category_id` → `categories` | `SET NULL`: the vehicle stays and becomes uncategorized |
| `vehicle_images.vehicle_id` → `vehicles` | `CASCADE`: images are deleted with the vehicle |
| `reviews.user_id` → `users` | `CASCADE`: a user's reviews are deleted with the user |
| `reviews.vehicle_id` → `vehicles` | `CASCADE`: a vehicle's reviews are deleted with it |
| `service_requests.user_id` → `users` | `CASCADE`: requests are deleted with their customer |
| `service_requests.vehicle_id` → `vehicles` | `SET NULL`: the request stays and becomes a general request |
| `service_request_history.service_request_id` → `service_requests` | `CASCADE` |
| `service_request_history.changed_by` → `users` | `SET NULL`: the history entry stays |
| `service_request_notes.service_request_id` → `service_requests` | `CASCADE` |
| `service_request_notes.author_id` → `users` | `SET NULL`: the note stays |

Other design choices: `price` is `NUMERIC(10,2)` so money is never stored as a float, `role` and `status` columns have `CHECK` constraints, and ratings are limited to 1-5 in the database as well as in the app.

## User Roles

| Role | What they can do |
| --- | --- |
| **Visitor** (not logged in) | Browse the home page, inventory and vehicle pages, read reviews, send a contact message, sign up or log in |
| **Customer** (`customer`) | Everything a visitor can do, plus write, edit, and delete their own reviews, submit service requests, and view their requests with their status history |
| **Employee** (`employee`) | Everything a customer can do, plus use the employee dashboard: edit vehicle details and availability, delete any review, view and update all service requests (status and notes), and read contact messages |
| **Owner** (`admin`) | Everything an employee can do, plus add and delete vehicles, add and remove vehicle images, add/rename/delete categories, and view all users and change their roles |

Access is checked on the server for every protected route. A user's role is read from the database on each protected request, so a role change takes effect immediately.

## Test Accounts

| Role | Email |
| --- | --- |
| Owner (admin) | `admin@example.com` |
| Employee | `employee@example.com` |
| Customer | `user@example.com` |

All test accounts use the shared course password (not listed here). They are created automatically the first time the server starts.

## Running Locally

1. Install [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/).
2. Install dependencies:
   ```
   pnpm install
   ```
3. Create a `.env` file in the project root:
   ```
   DB_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
   SESSION_SECRET=a-long-random-string
   NODE_ENV=development
   PORT=3000
   ```
   `.env` is listed in `.gitignore` and must never be committed. Passwords containing symbols must be URL-encoded in `DB_URL`.
4. Start the development server:
   ```
   pnpm dev
   ```
   On startup the app creates any missing tables, adds starter categories, vehicles and the test accounts (only if the database is empty), then listens on `http://127.0.0.1:3000`.

## Deployment (Render)

- **Build command:** `pnpm install`
- **Start command:** `pnpm start`
- **Environment variables:**
  - `DB_URL`: the connection string for the Render-connected PostgreSQL database
  - `SESSION_SECRET`: a long random string, different from your local one
  - `NODE_ENV`: `production` (turns on secure cookies and trusts Render's proxy)

The database tables are created automatically on the first start.

## Security Notes

- Passwords are hashed with bcrypt; login errors never reveal whether an email exists
- Every database query is parameterized; every form is validated and cleaned on the server (length, type, and range checks)
- All output is HTML-escaped by EJS
- Sessions: `HttpOnly`, `SameSite=Lax`, `Secure` in production, new session id on login, stored in PostgreSQL so they survive restarts
- Cross-site form posts are refused (origin check), request bodies are size-limited, and login, signup and contact requests are rate limited
- Security headers are set on every response, and errors show generic pages without server details

## Project Structure

```
server.js                     App setup: middleware, sessions, startup
src/
  controllers/                Route handlers (one file per area) and routes.js
  middleware/                 Auth checks, error handler, rate limit, security headers
  models/                     Database queries, setup.js, session store
    sql/                      schema.sql and seed.sql
  utils/                      Validation and text-cleaning helpers
  views/                      EJS templates (partials/, dashboard/, forms/, errors/)
public/                       CSS and vehicle images
```

## Known Limitations

- Vehicle images are added by URL or path (for example `/images/vehicles/camry.jpg`); there is no file upload.
- "Featured vehicles" on the home page are the four newest vehicles that are available, not hand-picked by the owner.
- The Financing, Trade-in, and About pages are placeholders with no real content yet.
- Employee notes on service requests are visible to staff only; customers cannot reply to them.
- The site does not send email (contact messages and request updates stay on the site), and there is no password reset, email verification, or account deletion.
- The inventory can be filtered by category only; there is no search, sorting, or pagination.
- A customer can post more than one review on the same vehicle.
- Rate limiting is kept in memory, so it resets when the server restarts.
- The database connection is configured with `rejectUnauthorized: false`, so the server's certificate is not strictly verified.
- There are no automated tests.
