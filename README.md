# TodoFlow

A full-stack task management web application built with **React, Vite, Tailwind CSS, Node.js, Express, and MongoDB**. Users can sign up with profile images (stored on Cloudinary), log in with JWT authentication, and create, search, edit, complete, and delete tasks.

---

## Tech Stack

- **Frontend (`Todo-frontend`):** React 19, Vite, Tailwind CSS, React Router, Axios
- **Backend (`Todo-backend`):** Node.js, Express 5, MongoDB (Mongoose), JWT, Bcrypt, Multer, Cloudinary

---

## Project Structure

```text
TodoFlow/
├── Todo-backend/          # Express API & MongoDB models/controllers
│   ├── public/temp/       # Temporary upload directory for Multer
│   ├── src/
│   │   ├── controllers/   # Auth & Todo request handlers
│   │   ├── db/            # MongoDB connection setup
│   │   ├── middlewares/   # JWT verification & Multer upload
│   │   ├── models/        # Mongoose User & Todo schemas
│   │   ├── routes/        # /api/users and /api/todo routers
│   │   ├── utils/         # ApiError, ApiResponse, AsyncHandler, Cloudinary
│   │   ├── app.js         # Express app, CORS, API routes & optional SPA serving
│   │   └── index.js       # Server entry point
│   └── .env.example       # Backend environment variable template
├── Todo-frontend/         # React + Vite client
│   ├── src/
│   │   ├── api/           # Axios instance with JWT & 401 handling
│   │   ├── components/    # Route guards (PrivateRoute)
│   │   ├── context/       # AuthContext provider
│   │   └── pages/         # Home, Login, Signup
│   ├── vercel.json        # SPA rewrite configuration for Vercel
│   └── vite.config.js     # Vite config with /api dev proxy
├── package.json           # Root monorepo scripts
└── render.yaml            # Render Blueprint configuration
```

---

## Features

- **User Authentication:** Register with avatar (required) and optional cover image uploaded via Multer + Cloudinary; login using email or username; JWT access & refresh tokens with secure logout.
- **Task Management (CRUD):** Create tasks with title and optional description, mark tasks completed/pending, edit existing tasks, and delete tasks.
- **Server-Side Search:** Search tasks by title or content via `/api/todo/searchTodo`.
- **Protected Routes:** Authenticated dashboard on `/` with automatic redirect to `/login` when unauthenticated.

---

## Getting Started (Local Development)

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas cluster (or local MongoDB)
- Cloudinary account

### 1. Clone and install dependencies
```bash
git clone https://github.com/Dhananjay-mangal/TodoFlow.git
cd TodoFlow
npm run install-all
```

### 2. Configure environment variables
Create `Todo-backend/.env` using `Todo-backend/.env.example`:

```env
PORT=8000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net
CORS_ORIGIN=http://localhost:5174

ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d

REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Run in development mode
Start the backend and frontend in separate terminals:

```bash
# Terminal 1 (Backend on http://localhost:8000)
npm run dev:backend

# Terminal 2 (Frontend on http://localhost:5174)
npm run dev:frontend
```

Vite automatically proxies `/api` requests to `http://localhost:8000`.

### Optional: Run unified production build locally
```bash
npm run build
npm start
```
The Express server will serve both the API and the built React app on `http://localhost:8000`.

---

## API Endpoints

### Health
- `GET /api/health` — Service health check

### Users (`/api/users`)
- `POST /api/users/register` — Register user (`multipart/form-data` with `avatar`, optional `coverImage`)
- `POST /api/users/login` — Login with `email` or `username` and `password`
- `POST /api/users/logout` — Logout user *(Protected)*

### Todos (`/api/todo`) *(All Protected)*
- `GET /api/todo/getAllTodos` — Fetch user's todos
- `GET /api/todo/searchTodo?search=<query>` — Search user's todos by title/content
- `POST /api/todo/addTodo` — Create a new todo
- `POST /api/todo/updateTodo/:id` — Update todo title, content, or completed status
- `POST /api/todo/deleteTodo/:id` — Delete a todo

---

## Deployment

### Option A: Frontend on Vercel + Backend on Render
1. **Backend (Render):**
   - Root Directory: `Todo-backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add all `Todo-backend/.env` variables and set `CORS_ORIGIN` to your Vercel URL (no trailing slash).
2. **Frontend (Vercel):**
   - Root Directory: `Todo-frontend`
   - Framework Preset: `Vite` (`npm run build` → `dist`)
   - Add Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`

### Option B: Single-Service Deployment on Render
- Leave Root Directory empty, use `npm run build` and `npm start` (or use `render.yaml`). Express serves both the built React frontend and `/api/*` from one URL.
