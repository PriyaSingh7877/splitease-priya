# SplitEasy
# SplitEasy

An expense-splitting web app. Friends create a private group, add shared expenses, and SplitEasy shows each person's balance and exactly **who should pay whom**.

Built as part of the CodGen virtual MERN program (Dec 2026).

**Live demo:** https://splitease-priya.vercel.app/
**Backend health check:** https://splitease-api-k4jq.onrender.com/api/health

> The backend runs on a free plan and sleeps when idle, so the first request after a break can take about a minute.

## Screenshots
![Login](screenshots/login.png)
![Group and expenses](screenshots/group.png)

## Features
- Register and log in (JWT, passwords hashed with bcrypt)
- Private groups of 2 to 6 members; each user only sees their own groups
- Add and delete shared expenses inside a group
- Totals, equal share per person and each member's balance
- **Settle Up**: the smallest set of payments that brings everyone to zero
- Loading and error states; logout returns to the login screen (automatic logout on 401)

## Tech stack
- **Frontend:** React, Tailwind CSS (Vite)
- **Backend:** Node.js, Express, MongoDB (Mongoose)
- **Auth:** JWT, bcryptjs
- **Testing:** Node's built-in test runner
- **Deployment:** Vercel (frontend), Render (backend), MongoDB Atlas

## How the settle-up works
1. For each member: balance = amount paid minus equal share.
2. The member who owes the most pays the member who is owed the most, the smaller of the two amounts.
3. Update both balances and repeat until everyone is at zero (at most members minus 1 payments).
4. Amounts are rounded to 2 decimals and anything below 0.01 is ignored.

The logic is a pure function (`server/settlements.js`) with 4 automated tests.

## API
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /api/health | No | Health check |
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Log in |
| GET | /api/auth/me | Yes | Current user |
| GET | /api/groups | Yes | List your groups |
| POST | /api/groups | Yes | Create a group |
| DELETE | /api/groups/:id | Yes | Delete a group and its expenses |
| GET | /api/groups/:id/expenses | Yes | List expenses |
| POST | /api/groups/:id/expenses | Yes | Add an expense |
| PUT | /api/groups/:id/expenses/:expenseId | Yes | Edit an expense |
| DELETE | /api/groups/:id/expenses/:expenseId | Yes | Delete an expense |
| GET | /api/groups/:id/settlements | Yes | Totals, balances and payments |

A missing or invalid token returns 401, bad input returns 400, and a group that does not exist or belongs to someone else returns 404.

## Run locally
### Server
```bash
cd server
npm install
cp .env.example .env   # then fill in your values
npm run dev
```
Environment variables (`server/.env`):
```
MONGO_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=change_me
CLIENT_URL=http://localhost:5173
```
Run the tests: `npm test`

### Client
```bash
cd client
npm install
npm run dev
```
Optional (`client/.env`): `VITE_API_URL=http://localhost:5000/api`

## What I learned
- Always compare passwords with `bcrypt.compare`, never with a hash.
- Filter every group query by the logged-in user to keep data private.
- Keep business logic in pure functions so it is easy to test.
- Round money to 2 decimals to avoid floating point errors.

## Author
Priya Singh | [GitHub](https://github.com/PriyaSingh7877)
