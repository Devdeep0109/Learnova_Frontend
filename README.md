# Learnova Frontend

Learnova is a React frontend for an AI-assisted learning and test platform. It supports user authentication, role-based dashboards, document upload, AI test generation, test publishing, student test attempts, and result review.

## Tech Stack

- React 19
- Vite
- React Router
- Axios
- Tailwind CSS
- ESLint

## Features

- Login and registration with JWT storage in `localStorage`.
- Role-based dashboard views for `STUDENT`, `FACULTY`, `SELF_USER`, and `ADMIN`.
- Faculty workflow for uploading documents, generating tests, publishing access links, and viewing student performance.
- Student workflow for joining tests by token, completing timed attempts, and reviewing results.
- Self-user workflow for generating practice tests and storing self-attempt results locally.
- Admin dashboard for viewing tests and attempts.

## Prerequisites

- Node.js
- npm
- Learnova backend running at `http://localhost:8080`

The frontend currently calls the backend with hard-coded local URLs such as `http://localhost:8080/auth` and `http://localhost:8080/api/...`.

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview a production build:

```bash
npm run preview
```

Run linting:

```bash
npm run lint
```

## App Routes

- `/` redirects to `/login`
- `/login` shows the login page
- `/register` shows the registration page
- `/dashboard` shows the role-based dashboard
- `/join/:token` starts a published test attempt
- `/join/*` accepts pasted or expanded join links
- `/test/:testId/attempt` starts a generated self-practice test

## Project Structure

```text
learnova-frontend/
|-- public/              # Static assets
|-- src/
|   |-- assets/          # App images and React/Vite assets
|   |-- components/      # Screens and feature components
|   |-- services/        # API service helpers
|   |-- App.jsx          # Route definitions
|   |-- main.jsx         # React entry point
|   `-- index.css        # Global styles
|-- eslint.config.js
|-- package.json
|-- tailwind.config.js
`-- vite.config.js
```

## Backend Integration

The frontend expects the backend to expose endpoints for:

- Authentication: `/auth/register`, `/auth/login`
- Document upload: `/api/documents/upload`
- Test generation and publishing: `/api/test/generate`, `/api/test/{id}/publish`
- Test attempts: `/api/test/join/{token}`, `/api/test/submit/{attemptId}`
- Results and review: `/api/test/my-results`, `/api/test/attempts/{attemptId}/review`
- Faculty reporting: `/api/faculty/...`
- Admin data: `/api/admin/...`

Most protected requests send the JWT as:

```text
Authorization: Bearer <token>
```

## Notes

- User data, JWTs, and self-practice results are stored in browser `localStorage`.
- The backend base URL is not yet environment-configurable. Update the API URLs in `src/services/authService.js` and component API calls if your backend runs somewhere else.
- The project uses Vite, so environment variables intended for frontend code should be prefixed with `VITE_` if added later.
