# ScholarReview

Local-first academic proposal review platform. This first feature delivers the landing page, registration, login, logout, session restoration, protected dashboard and SQLite persistence.

## Requirements
- Python 3.11+
- Node.js 20+

## Backend setup (Windows PowerShell)
```powershell
cd D:\scholar-review\backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```
Paste the generated value into `SECRET_KEY` in `.env`.

Start backend:
```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Health: http://127.0.0.1:8000/api/health  | API docs: http://127.0.0.1:8000/docs

## Frontend setup (second PowerShell window)
```powershell
cd D:\scholar-review\frontend
npm install
npm run dev
```
Open http://127.0.0.1:5173

## Security and deployment
Passwords use Argon2. Access tokens are stored in HttpOnly cookies, not localStorage. Mutating auth requests require a signed CSRF token. Login and registration are rate limited. Keep `.env`, database files and user documents out of Git. Before public deployment, enable HTTPS, set `COOKIE_SECURE=true`, configure trusted hosts and reverse-proxy headers, use a shared rate-limit store for multiple workers, and review the production security configuration. The development configuration is intended for localhost only.

Document uploads, review history and Ollama integration are the next features; they are not yet implemented in this foundation.

## Document management (Feature 2)
- Upload student proposals as PDF or DOCX.
- Upload reviewer templates as DOCX.
- Maximum upload size: 25 MB.
- Documents are stored privately under `backend/storage`, separated by authenticated user ID.
- The backend validates PDF signatures and DOCX package structure, extracts text, and records a SHA-256 digest and document metadata.
- Authenticated users can list, download and delete only their own documents.
- Open `/documents` after signing in to manage uploaded files.

The existing SQLite database is retained. The new `documents` table is created on application startup through SQLAlchemy metadata initialization.
