# SplitEasy

An expense splitter (MERN): friends add shared expenses and see who owes whom.

## Tech
React, Tailwind CSS, Node.js, Express, MongoDB Atlas, Mongoose

## Run the server
cd server
npm install
# copy .env.example to .env and add your MONGO_URI
npm run dev

## Run the client
cd client
npm install
npm run dev

## API
GET/POST /api/people, DELETE /api/people/:id
GET/POST /api/expenses, PUT/DELETE /api/expenses/:id