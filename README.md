# Excel Manager (React + Node + MongoDB)

This repository contains a full-stack application for secure Excel file uploads with JWT authentication.

Backend (backend): Node.js + Express + MongoDB
Frontend (frontend): React (Vite) + Axios + Bootstrap

Setup

1. Backend

```powershell
cd backend
npm install
copy .env.example .env
# edit .env to set MONGO_URI and JWT_SECRET
npm run dev
```

2. Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

API

- POST /api/auth/register
- POST /api/auth/login
- POST /api/files/upload (protected)
- GET /api/files (protected) supports `?page=` and `?limit=`

Notes

- JWT secret must be set in backend `.env` as `JWT_SECRET`.
- Uploaded files are served from `/uploads` and saved in `backend/uploads`.
