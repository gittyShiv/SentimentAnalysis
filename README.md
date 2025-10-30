# Reddit Risk Analyzer

A full-stack demo that fetches Reddit posts, classifies sentiment and risk, and visualizes results with interactive charts and a map. The backend is a FastAPI service using a DistilBERT-based classifier + VADER for sentiment; the frontend is a React app (create-react-app) that provides a polished UI, charts and per-category sample browsing.

This README explains how to set up the project locally, run the backend and frontend, configure credentials, test the system, and debugging tips.

---

Table of contents
- Project overview
- Features
- Repository layout
- Prerequisites
- Installation (backend)
- Installation (frontend)
- Environment variables and secrets
- Running (development)
  - Backend
  - Frontend
- API endpoints (Quick reference)
- Frontend behavior & pages
- Mock mode (dev)
- Debugging & common issues
- Improving model / model files
- Docker (optional)
- Contributing
- Security & privacy
- License
- Contact

---

Project overview
This project fetches posts from Reddit, computes sentiment using VADER, performs risk classification using a DistilBERT classifier, aggregates counts, extracts geolocations, and presents an interactive UI to inspect results. It is intended as a demo and development scaffold, not a production-ready service.

Features
- FastAPI backend with endpoints to start analysis, poll job status, and fetch results
- DistilBERT-based classifier that supports both full-model and state_dict saves
- VADER sentiment analysis for quick sentiment labels
- Geolocation extraction and basic caching to avoid geocoding throttles
- React frontend with:
  - Scrollable, themed landing page
  - Fetch / Analyze page with friendly UX
  - Sentiment & Risk charts (click cards to inspect per-category samples)
  - Top 5 risky locations map with attractive markers and list
- CSV download from sample modal
- Dev conveniences: session result caching, modal-based sample inspection

Repository layout
- backend/
  - app/
    - main.py             - FastAPI app and route wiring
    - model_server.py     - model + tokenizer loader and prediction utils
    - reddit_fetcher.py   - logic to fetch Reddit posts (PRAW)
    - geolocation.py      - extract & geocode locations
    - schemas.py          - Pydantic request/response models
    - check_model_load.py - small smoke-test script for model + tokenizer
    - models/             - place your model files here (distilbert_risk_classifier_new.pth, label_encoder.pkl)
  - .venv/                - optional local virtualenv
  - requirements.txt
  - Dockerfile (optional)
- frontend/
  - public/
    - images/             - add hero/gauge/logo/leaflet icons here
  - src/
    - api.js              - axios wrapper for backend API
    - App.jsx
    - pages/              - Landing, FetchForm, SentimentResults, RiskResults, GeoResults
    - components/         - Header, Footer, ResultCard, SampleModal, LoadingProgress
    - styles/theme.css    - central styles and landing page styles
  - package.json
  - README.md (frontend-specific quick-start)

Prerequisites
- Python 3.10+ (3.11/3.12 should work, but check compatibility of PyTorch wheel)
- Node.js 18+ and npm or yarn
- If using GPU for torch: CUDA-compatible GPU and correct torch wheel
- (Optional) Docker & docker-compose for containerized run
- Internet connection for model downloads (Hugging Face) and Reddit API

Installation — backend (local, recommended)
1. Create a virtual environment and activate it:
   - Linux/macOS:
     ```
     python -m venv backend/.venv
     source backend/.venv/bin/activate
     ```
   - Windows (PowerShell):
     ```
     python -m venv backend\.venv
     backend\.venv\Scripts\Activate.ps1
     ```

2. Install backend dependencies:
   ```
   pip install --upgrade pip
   pip install -r backend/requirements.txt
   ```

3. Install torch (choose CPU or CUDA):
   - CPU-only:
     ```
     python -m pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision torchaudio
     ```
   - GPU: pick the correct command at https://pytorch.org/get-started/locally/ and run it with `python -m pip install ...`

4. If you want the backend to automatically load environment from backend/.env, install python-dotenv:
   ```
   pip install python-dotenv
   ```

5. Place model files in `backend/app/models/`:
   - `distilbert_risk_classifier_new.pth` — either a full model (torch.save(model)) or a state_dict
   - `label_encoder.pkl` — optional (sklearn LabelEncoder or mapping)

Installation — frontend
1. Move into frontend folder:
   ```
   cd frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```
   or
   ```
   yarn
   ```

3. Add images to `frontend/public/images/`:
   - hero-1.jpg, gauge.jpg, reddit-icon.png, chat-wall.jpg
   - Leaflet marker images (if you prefer native markers): `marker-icon.png`, `marker-icon-2x.png`, `marker-shadow.png` (you can copy from node_modules/leaflet/dist/images/)

Environment variables and secrets
Create a `.env` file in the backend directory (DO NOT commit). Example `backend/.env`:
```
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret
REDDIT_USER_AGENT=your_user_agent_here
GEOPY_USER_AGENT=reddit-risk-analyzer
```

Important:
- The backend must have these env vars available when the uvicorn process starts. Creating `.env` is not enough unless you:
  - Load it via python-dotenv in your code, or
  - Export variables in the shell before starting uvicorn, or
  - Use docker-compose env handling.

Examples:
- PowerShell (current session):
  ```
  $env:REDDIT_CLIENT_ID="..."
  $env:REDDIT_CLIENT_SECRET="..."
  $env:REDDIT_USER_AGENT="..."
  uvicorn app.main:app --reload --port 8000
  ```
- Bash:
  ```
  export REDDIT_CLIENT_ID="..."
  export REDDIT_CLIENT_SECRET="..."
  export REDDIT_USER_AGENT="..."
  uvicorn app.main:app --reload --port 8000
  ```

Running (development)
Backend:
- From repository root, while backend venv is active:
  ```
  cd backend
  uvicorn app.main:app --reload --port 8000
  ```
- The app will print startup logs and a message when model/tokenizer are ready. Visit:
  - Swagger UI: http://127.0.0.1:8000/docs
  - OpenAPI JSON: http://127.0.0.1:8000/openapi.json

Frontend:
- From repository root:
  ```
  cd frontend
  npm start
  ```
- Open the UI: http://localhost:3000

API endpoints (quick reference)
- POST /api/start-analysis
  - Body example:
    ```json
    { "n_posts": 300, "subreddits": ["depression","suicidewatch"], "keywords": null }
    ```
  - Returns: { "job_id": "<uuid>" }

- GET /api/status/{job_id}
  - Returns job status and progress:
    ```json
    { "job_id": "...", "status": "running|queued|completed|failed", "progress": 45, "error": null }
    ```

- GET /api/results/{job_id}
  - Returns aggregated results:
    ```json
    {
      "counts_sentiment": { "Positive": 42, "Neutral": 10, "Negative": 8 },
      "counts_risk": { "Low": 32, "Moderate": 18, "High": 10 },
      "top_locations": [
         { "address": "...", "count": 12, "lat": 12.3, "lon": 45.6, "samples": [...] },
         ...
      ],
      "sample_rows": [ { "ID":..., "Title":..., "Combined_Text":..., "Sentiment":..., "Risk_Level":..., "URL":... }, ... ]
    }
    ```

Frontend behavior & pages
- Landing (/) — scrollable, themed page with hero and feature sections.
- Fetch (/fetch) — user enters number of posts and optional subreddits. Starts an analysis job and polls status. Stores last result in sessionStorage for navigation.
- Sentiment (/sentiment) — shows sentiment distribution bar chart. Click each card to open modal with per-category samples (download CSV, copy text).
- Risk (/risk) — shows Low / Moderate / High distribution pie chart. Cards open per-category modal with samples.
- Top Locations (/geo) — interactive map showing top 5 high-risk locations, with attractive custom SVG markers and a right-side list (click open sample, copy text).

Mock mode (development testing without Reddit credentials)
If you do not want to use Reddit credentials while developing, enable mock mode:
- Option 1 (fast): Start the backend with a small change in `reddit_fetcher.py` or call an alternate endpoint that reads a local CSV (the repository contains `check_model_load.py` and we can add a small `mock` toggle to /api/start-analysis).
- Option 2: Provide a local sample results JSON to the frontend (put in `frontend/public/sample_latest_result.json`) and manually set it in sessionStorage for UI development:
  - In browser console:
    ```js
    sessionStorage.setItem("latestResult", fetch('/sample_latest_result.json').then(r=>r.json()).then(j=>JSON.stringify(j)));
    ```

Debugging & common issues
- Pylance / "Import 'torch' could not be resolved" in VS Code:
  - Select the correct Python interpreter (`backend/.venv/bin/python` or `backend\.venv\Scripts\python.exe`) in VS Code.
  - Reload window and restart language server.

- ModuleNotFoundError: torch when running script:
  - Ensure you activated the same venv where you installed torch.
  - Use `python -m pip show torch` to confirm installation.
  - Run `backend/.venv/bin/python backend/app/check_model_load.py` (adjust for Windows path).

- AttributeError: 'OrderedDict' object has no attribute 'to'
  - This means your model file is a `state_dict`. The loader in `model_server.py` supports both full-model and state_dict; ensure the model architecture in `model_server.py` matches the one used in training. If you have the original model class in training code, it is best to re-save the full model:
    ```py
    torch.save(model, "distilbert_risk_classifier_full.pth")
    ```

- Missing Reddit credentials:
  - Ensure `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET` are set in the environment seen by the running uvicorn process, or load backend/.env via python-dotenv in `main.py`:
    ```py
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
    ```

- Model download is slow (Hugging Face):
  - First run may download transformer model from HF and safetensors; it caches in HF cache. Consider placing model files in `backend/app/models/` to avoid re-downloading.

Improving model / model files
- If you trained the classifier and only have a `state_dict`, ensure `model_server.py` contains the same classifier class and matching final layer sizes.
- If you have the original training code, saving the whole model (`torch.save(model, path)`) is convenient for serving.
- If the classifier uses DataParallel, state_dict keys may be prefixed with `module.` — `model_server.py` normalizes keys by stripping `module.`.

Docker (optional)
- The repo may contain a `docker-compose.yml` and a `Dockerfile`. If using docker-compose, create a `.env` (next to `docker-compose.yml`) with your Reddit credentials and run:
  ```
  docker-compose up --build
  ```
- Ensure `backend/app/models/` is mounted into the container if you want local model files used instead of download.

Contributing
- This repository is a demo. To contribute:
  - Fork and create a feature branch.
  - Run tests (if any) and ensure linting.
  - Open pull requests with clear descriptions of fixes or features.
  - Avoid committing secrets — never include real credentials in commits.

Security & privacy
- Treat Reddit `client_id` and `client_secret` as secrets — do not commit them.
- The demo fetches public Reddit posts only. If you extend to store posts, use proper data retention and privacy policies.
- If you deploy to production, replace `allow_origins=["*"]` CORS policy with a curated list of allowed origins and add authentication.

License
- This project includes multiple third-party libraries (FastAPI, Transformers, React, Chart.js, Leaflet). Check each dependency license.
- The project scaffold itself is provided "as-is" for demo and educational purposes. Add a LICENSE file if you require a formal license.

Contact
- For help integrating your model or adapting the frontend, open an issue in this repository or reach out to the maintainer.

---

Developer notes (local)
- If adjusting the frontend, images live at `frontend/public/images/`.
- To debug model loading: run `backend/.venv/Scripts/python.exe backend/app/check_model_load.py` (Windows) and inspect printed outputs.
- To make frontend use a backend hosted elsewhere, set `REACT_APP_API_URL` in `frontend/.env` (e.g., `REACT_APP_API_URL=http://your-host:8000/api`).

Thank you — enjoy exploring Reddit Risk Analyzer. If you want, I can:
- Add sample `.env.example` files,
- Add a devcontainer for VS Code for fully reproducible developer environment,
- Or push a `docker-compose` example that preloads a sample result and runs frontend + backend for demo.