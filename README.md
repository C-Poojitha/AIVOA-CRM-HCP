# AIVOA CRM: AI-First HCP Interaction Module

A premium, glassmorphic CRM application designed for healthcare sales representatives. This module features a side-by-side workspace integrating a **Structured Form** and an **AI Assistant Chat**, a multi-view navigation menu, clinical timeline logs, and automated AI entity extraction.

---

## 🚀 Two-Way Workflow Architecture

The application supports two unified workflows for logging healthcare professional (HCP) interactions:-

```
          [Structured Form Pathway]              [AI Assistant Chat Pathway]
                      │                                       │
            User fills details manually              User chats with AI companion
                      │                                       │
                      ▼                                       ▼
             (Optional) AI Summarize                 LangGraph Agent processes
            Bypasses database logging                 Extracts summary & sentiment
                      │                                       │
                      ▼                                       ▼
            User reviews draft details                Auto-populates Form Draft
                      │                                       │
                      ▼                                       ▼
             User clicks "Submit"                     Commits log directly to DB
                      │                                       │
                      └───────────────────┬───────────────────┘
                                          │
                                          ▼
                                MySQL / SQLite Database
                                          │
                                          ▼
                             Interactions Timeline Table
```

---

## 📋 Step-by-Step Demo Flow

Follow these steps to experience the complete CRM interaction logging flow:

### **Step 1: Open the Log HCP Interaction Screen**
- Navigate to the **Log Interaction** panel via the sidebar navigation menu.
- The interface displays the **Structured Form** on the left and the **AI Assistant** on the right side-by-side.

### **Step 2: Enter Interaction Details**
- Select a doctor (e.g. **Dr. Sarah Johnson**) from the **HCP / Doctor Name** dropdown at the top of the form.
- Fill in the **Interaction Type** (In-person), **Date** (e.g. `2026-07-13`), and **Discussion Topic** (e.g. `AI-VOA Product Discussion`).

### **Step 3: Type Meeting Notes**
- Type the raw discussion notes in the **Notes / Discussion Summary** text box (e.g. *"Met Dr. Sarah Johnson to discuss the AI-VOA product. She showed interest in the features and asked for more details about the implementation and pricing."*).
- *(Optional)* Click **AI Summarize** to generate a 2-sentence summary and sentiment analysis without committing the log to the database.

### **Step 4: Use the AI Assistant**
- Alternatively, type a natural-language description of the meeting in the **AI Assistant** chat box:
  > *"Doctor showed interest in AI-VOA product. She liked the features but asked about pricing and implementation time. Please generate summary, sentiment and next steps."*
- Hit Enter or click the Send arrow button.

### **Step 5 & 6: AI Processes & Returns Structured Data**
- The LangGraph Agent calls the `log_interaction` tool.
- The chat assistant returns a structured markdown response with:
  - **Summary**: A professional 2-sentence clinical highlight.
  - **Sentiment**: Detects positive/neutral/negative rating (e.g. `🟢 Positive`).
  - **Key Points**: Bullets detailing features liked, pricing questions, etc.
  - **Follow-up Suggestion**: Next steps (e.g. *"Share pricing details and implementation timeline. Schedule a demo next week."*).

### **Step 7: Form Auto-Filled**
- The Structured Form on the left is **automatically populated** with the AI-extracted details (Summary, Positive Sentiment, and Follow-up notes).

### **Step 8: Save & View in Timeline**
- Review the form fields and click **Submit** to finalize the log.
- Click the **Interactions** menu in the sidebar navigation to see the new record in the clinical timeline list table!

---

## 🛠️ Technology Stack

- **Frontend**: React (v19) + Redux Toolkit + Lucide React + Vite (v8) + Vanilla Glassmorphism CSS
- **Backend**: FastAPI (Python v3.9+) + LangGraph + SQLAlchemy ORM
- **Database**: SQLite (local default) / MySQL 8.0
- **AI Models**: Groq Cloud APIs (`gemma2-9b-it` / `llama-3.3-70b-versatile`) or local rules-based **Mock LLM** simulation model.

---

## ⚙️ Getting Started

### 1. Database Seeding
Navigate to the root directory and seed the database with mock doctor and interaction records (including Cardiology, Oncology, Pediatrics, etc.):
```bash
python backend/verify_db.py
```
*Note: Connects to local SQLite `crm_hcp.db` automatically if MySQL environment variables are not configured.*

### 2. Start Backend Server
Run the FastAPI development server:
```bash
python run.py
```
The server will run on `http://127.0.0.1:8000`.

### 3. Start Frontend Development Server
Navigate to the `frontend/` directory, install package dependencies, and run:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

---

## 🧪 Verification & Testing

- **Backend Endpoints**: To test the integrity of the API, run:
  ```bash
  python backend/verify_endpoints.py
  ```
- **Frontend Code Quality**: To lint and verify syntax checks, run:
  ```bash
  npm run lint
  ```
- **Local Simulation**: You can test the AI companion out-of-the-box **without a Groq API key**; the Mock LLM will automatically intercepts requests and emulate the LangGraph tools.
