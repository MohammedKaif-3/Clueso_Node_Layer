# 🎬 Clueso.io – Functional Clone

A full-stack functional clone of **Clueso.io**, built as part of the technical assignment.  
This project focuses on **product understanding**, **system integration**, and **end-to-end workflows**, rather than pixel-perfect UI.

---

🔗 **Demo Video and Documentation:**  
[View on Google Drive](https://drive.google.com/drive/folders/1L7R5WzAPOEGCvd82SCuyd_IcUfXiPlra?usp=drive_link)

## 🚀 What This Project Is

This is a **working, extensible clone of Clueso.io**, covering its **core workflows**:

- Authentication & onboarding
- Dashboard & recordings management
- Video player with transcript & feedback
- Browser extension → backend → frontend communication
- AI-powered features (translation / dubbing – partial, documented)

> ⚠️ Note: The **video player and extension base** were part of the starter codebase.  
> My contribution focuses on **auth, dashboard, data storage, feedback system, and AI workflows integration**.

---

## 🧠 My Core Contributions

### ✅ Implemented by Me

#### 1️⃣ Authentication System
- Email/password + Google OAuth
- JWT stored in **HTTP-only cookies**
- Centralized `AuthContext` for frontend state
- Protected routes (dashboard, recordings, player)
- Backend session validation

#### 2️⃣ Dashboard Experience
- Sidebar navigation (Home, Recordings, Templates, Settings)
- Recordings list (table-based, Clueso-like UX)
- User info display
- Delete recording with modal
- Clean UX separation per tab

#### 3️⃣ Data Management (MongoDB)
- User-based ownership for recordings
- Recording schema with:
  - sessionId
  - media paths
  - events
  - timestamps
  - status
  - feedback array
- Secure APIs scoped per authenticated user

#### 4️⃣ Feedback Collection System
- Timestamped feedback per recording
- Multiple feedback entries per recording
- Feedback panel (popup to save space)
- Click feedback → seek video time
- Backend APIs:
  - Add feedback
  - Fetch feedback per recording

#### 5️⃣ System Communication
- Browser extension → Node.js backend
- Chunked upload (audio + video)
- Recording processing pipeline
- Frontend consumes processed data cleanly

#### 6️⃣ Translator (Partial – Documented)
**Video Dubbing / Translation Workflow**
- Upload video manually
- Extract audio
- Speech-to-Text (Deepgram)
- Text Translation (Google Translate)
- Text-to-Speech (Deepgram TTS via Python service)
- Translated audio returned to frontend

> ❗ Audio is **not merged back into video yet**  
> This is intentional and documented for future implementation.

---


### Tech Stack
- **Frontend**: Next.js (App Router), Tailwind CSS
- **Backend**: Node.js, Express, Passport, JWT
- **Database**: MongoDB (Mongoose)
- **AI / Media**:
  - Deepgram (STT + TTS)
  - Google Translate
  - FFmpeg (audio extraction)
  - Python microservice for TTS (existing service)
- **Auth**: Google OAuth + JWT Cookies

---

## 🔐 Authentication Flow (High Level)

1. User logs in (Email / Google)
2. Backend verifies credentials
3. JWT issued in HTTP-only cookie
4. Frontend `AuthContext` loads user
5. Protected routes validated via `/is-auth`

---

## 📼 Recording Flow

1. Browser extension captures:
   - Video
   - Audio
   - DOM events
2. Chunks uploaded to backend
3. Backend finalizes streams
4. Recording saved to disk
5. Metadata + ownership saved to MongoDB
6. Recording appears in dashboard

---

## 💬 Feedback Flow

1. User watches recording
2. Pauses video → leaves feedback
3. Timestamp captured automatically
4. Feedback saved inside recording document
5. Feedback displayed in panel
6. Clicking feedback seeks video

---

## 🌍 Video Translation (Dub) Flow

1. User uploads video
2. Audio extracted via FFmpeg
3. Deepgram → Speech-to-Text
4. Google Translate → Target language
5. Python service → Text-to-Speech
6. Translated audio returned to frontend

> 📌 **Future improvement**: merge dubbed audio with original video

---

# ⚙️ Local System Setup — Clueso.io Clone

This guide explains how to run the **Clueso clone** locally on your system.  
All services run independently and communicate with each other.

---

## ✅ Prerequisites

Install the following before starting:

- **Node.js** ≥ 18  
- **Python** ≥ 3.9  
- **MongoDB** (local or Atlas)
- **FFmpeg** (must be added to system PATH)
- **Google Chrome** (for browser extension)

Verify installations:
```bash
node -v
python --version
ffmpeg -version
```
Product Ai setup
Create Virtual Env
```bash
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

pip install -r requirements.txt
python main.py
```

Backend setup
Create .env and following variables
```bash
PORT=3001

# Deepgram
DEEPGRAM_API_KEY=your-key

# Python service
PYTHON_SERVICE_URL=http://localhost:8000
PYTHON_SERVICE_TIMEOUT=30000

# Environment
NODE_ENV=development

DBURL=mongodb://localhost:27017/

JWT_SECRET=your-jwt-secret-here

# BREVO_API_KEY
BREVO_API_KEY = your-key
SENDER_EMAIL = sender-email

GOOGLE_CLIENT_ID = your-client-id
GOOGLE_CLIENT_SECRET = your-client-secret

npm install
npm run dev
```

Frontend setup
Create .env.local and add backend url
```bash
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001

npm install
npm run dev
```
