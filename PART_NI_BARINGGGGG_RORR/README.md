# Member 3 – Attendance and Evaluation Management (SQLite)

This version does **not** need XAMPP or a separately running MySQL server.
It uses SQLite through `better-sqlite3`. The database is created automatically
as `backend/data/member3.sqlite` the first time the backend starts.

## Requirements
- Node.js 18 or newer
- Visual Studio Code (or another code editor)

## 1. Start the backend
```bash
cd backend
npm install
npm run dev
```
The API runs at http://localhost:5000 and creates the SQLite database automatically.

## 2. Start the React frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## Features
- Record Time In and Time Out
- View attendance history
- Calculate completed training hours
- Submit supervisor evaluations (five rating criteria and comments)
- View evaluation history
- SQLite stores records locally between restarts

## Database
The database file is `backend/data/member3.sqlite`. Do not delete it if you want to keep your records.
To back it up, stop the backend and copy that file.

## Important
This is a local school-project starter. It has no login/role security and is not configured for public internet deployment. Use a proper authentication system before handling real student records.
