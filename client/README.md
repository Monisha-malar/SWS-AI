# Document Dashboard

A full stack document management dashboard for uploading, tracking, downloading, and notifying users about PDF document uploads.

## Features

- React + Vite + Tailwind CSS white and blue dashboard UI
- Livvic font with responsive professional cards and tables
- Single and bulk PDF upload with drag-and-drop support
- Per-file upload progress, status labels, and friendly error states
- Express API with Multer local storage in `backend/uploads`
- SQLite persistence for documents and notifications
- Socket.IO real-time notification badge updates
- Persistent notification dropdown with mark-as-read actions
- PDF download by document id
- SWS AI Company Assistant chatbot with RAG over uploaded PDF documents
- Document-only answers with Gemini AI support and local fallback when no API key is configured

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Axios, Socket.IO Client, Lucide React
- Backend: Node.js, Express.js, Multer, SQLite, Socket.IO, PDF text extraction
- Database: SQLite
- Storage: Local `backend/uploads` folder
- AI: Gemini API via `GEMINI_API_KEY`

## Folder Structure

```text
document-dashboard/
  frontend/              # This workspace root contains the frontend files
    src/
      components/
        Header.jsx
        UploadBox.jsx
        DocumentTable.jsx
        NotificationPanel.jsx
      App.jsx
      main.jsx
      index.css
    package.json
    vite.config.js
  backend/
    uploads/
    database/
      db.js
    rag.js
    server.js
    package.json
  README.md
```

## Backend Setup

```bash
cd backend
npm install
npm run dev
```

The backend runs at `http://localhost:5000`.

Create `backend/.env` when you want real Gemini answers:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Without `GEMINI_API_KEY`, the chatbot still works in fallback mode and returns only relevant excerpts from uploaded company documents.

## Frontend Setup

From the workspace root:

```bash
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

If you move these files into a separate `frontend/` folder, use the requested commands:

```bash
cd frontend
npm install
npm run dev
```

## How To Run Locally

1. Start the backend with `cd backend && npm install && npm run dev`.
2. Start the frontend from the workspace root with `npm install && npm run dev`.
3. Open `http://localhost:5173`.
4. Upload one or more PDF files.
5. Uploading more than 3 files creates a persistent real-time notification.

## API Endpoints

- `POST /api/upload` accepts multiple PDF files with field name `files`
- `GET /api/documents` returns uploaded documents
- `GET /api/documents/download/:id` downloads a document
- `GET /api/notifications` returns notifications ordered by latest first
- `PATCH /api/notifications/:id/read` marks one notification as read
- `PATCH /api/notifications/read-all` marks all notifications as read
- `POST /api/chat` asks the SWS AI assistant using RAG over uploaded PDFs

Chat request:

```json
{
  "message": "What is the annual leave policy?"
}
```

Chat response:

```json
{
  "answer": "Answer from documents...",
  "sources": ["Leave Policy.pdf", "HR Policy.pdf"]
}
```

## Database Schema

```sql
CREATE TABLE documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  originalName TEXT,
  storedName TEXT,
  size INTEGER,
  type TEXT,
  uploadDate TEXT,
  path TEXT
);

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT,
  type TEXT,
  timestamp TEXT,
  read INTEGER DEFAULT 0
);

CREATE TABLE document_chunks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  documentId INTEGER,
  documentName TEXT,
  chunkIndex INTEGER,
  content TEXT,
  embedding TEXT,
  createdAt TEXT,
  FOREIGN KEY (documentId) REFERENCES documents(id)
);
```

## Deployment Notes

- Set `PORT` for the backend host if needed.
- Update the frontend API URL and backend CORS origin for production domains.
- Use durable disk storage or object storage for uploaded files in production.
- Back up `backend/database/document_dashboard.sqlite` if using SQLite in production.

## Git Commit Reminder

After testing locally, commit the completed project:

```bash
git add .
git commit -m "Build full stack document dashboard"
```
