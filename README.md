# 📰 AI Powered Fake News  Detector

A **full-stack application** for detecting fake news using **FastAPI (backend)**, **React + Vite (frontend)**, and **Hugging Face Transformers**.

---

## 📂 Project Structure

```
Fake-News-Full-Stack/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── main.py          # Entry point
│   │   ├── nlp_engine.py    # Hugging Face integration
│   │   ├── scoring.py       # Credibility scoring logic
│   │   ├── scraper.py       # Article scraping
│   │   ├── config.py        # Config handler
│   │   ├── models.py        # Pydantic schemas
│   ├── requirements.txt     # Python dependencies
│   ├── config.yaml          # Configurations
│   ├── domain_reputation.json # Reputation data
│
├── frontend/                # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js           # Handles API calls to FastAPI
│   │   ├── components/
│   │   │   ├── InputForm.js
│   │   │   ├── ResultCard.js
│   │   │   ├── HistorySection.js
│   ├── public/
│   │   ├── index.html
│   ├── package.json         # Frontend dependencies
│
├── README.md
```

---

## 🚀 Getting Started

### 1. Clone Repository
```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
```

### 2. Setup Backend (FastAPI)
```bash
cd backend
python -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend will start at: **http://127.0.0.1:8000**

### 3. Setup Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

Frontend will start at: **http://127.0.0.1:5173**

---

## 🤖 Hugging Face Integration

The backend uses **Hugging Face Transformers** to analyze text:
- Model: `distilbert-base-uncased-finetuned-sst-2-english`
- Used for text classification and credibility scoring.

---

## 🛠 Tech Stack

- **Backend:** FastAPI, Uvicorn, Pydantic, Hugging Face Transformers
- **Frontend:** React, Vite, Axios
- **Other:** BeautifulSoup, Requests, YAML config

---

## 📌 API Endpoints

- `POST /analyze_text` → Analyze text for credibility
- `POST /analyze_url` → Scrape + analyze URL
- `GET /config` → Returns system config
- `GET /health` → Health check

---

## 🧪 Example Usage

```bash
curl -X POST "http://127.0.0.1:8000/analyze_text" -H "Content-Type: application/json" -d '{"text": "Aliens landed on earth!"}'
```

Response:
```json
{
  "text": "Aliens landed on earth!",
  "score": 0.12,
  "label": "fake"
}
```

---




---

## 📄 License
MIT License © 2025
