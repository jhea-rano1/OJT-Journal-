# OJT Journal - React Frontend

React.js frontend for the OJT Journal Management System. The full setup guide, API documentation, database explanations, and testing checklist are in the project root [`README.md`](../README.md).

## Quick Start

```bash
npm install
npm start
```

The React app runs at `http://localhost:3000`. It expects the Express API at `http://localhost:5000`.

Open the app and create a student account from the registration page. Login and registration use backend session cookies and bcrypt-hashed passwords.

Start the backend in another terminal:

```bash
cd ../ojt-journal-api
npm start
```

`src/setupProxy.js` forwards `/api` and `/uploads` requests from port 3000 to the Express server.

## Production Preview

```bash
npm run build
cd ../ojt-journal-api
npm start
```

The Express server serves the compiled app at `http://localhost:5000`.

## Main Source Files

- `src/App.jsx` - authenticated application layout and routes
- `src/context/AuthContext.jsx` - session state, login, logout, and registration
- `src/context/ThemeContext.jsx` - light, dark, and system theme preference
- `src/components/ThemeToggle.jsx` - theme switching control
- `src/components/auth/` - login, registration, and shared authentication layout
- `src/components/` - one component per module plus shared UI
- `src/services/api.js` - Fetch API wrapper
- `src/utils/format.js` - date, time, and hour formatting
- `src/setupProxy.js` - development proxy to Express
- `src/App.css` - responsive layout, cards, tables, forms, modal, toast, and print styles
