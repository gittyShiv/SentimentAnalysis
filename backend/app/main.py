from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from uuid import uuid4
from .model_server import ModelServer
from .reddit_fetcher import fetch_reddit_data_with_limit
from .jobs_store import JOBS
from .schemas import StartRequest, JobStatusResponse, ResultsResponse

app = FastAPI(title="Reddit Risk Analyzer API")

# Allow CORS from frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # set to frontend origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model_server = ModelServer()  # loads model, tokenizer, label encoder, etc.

@app.post("/api/start-analysis", response_model=dict)
async def start_analysis(request: StartRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid4())
    JOBS[job_id] = {"status": "queued", "progress": 0, "result": None, "error": None}
    # run job in background
    background_tasks.add_task(run_job, job_id, request)
    return {"job_id": job_id}

async def run_job(job_id: str, request: StartRequest):
    try:
        JOBS[job_id]["status"] = "running"
        JOBS[job_id]["progress"] = 5

        # Fetch reddit posts (fetch_reddit_data_with_limit returns a DataFrame)
        df = fetch_reddit_data_with_limit(limit=request.n_posts, subreddits=request.subreddits, keywords=request.keywords)
        JOBS[job_id]["progress"] = 30

        # Run classification (returns dataframe with Sentiment and Risk_Level columns)
        classified_df = model_server.classify_posts_df(df, batch_size=32)
        JOBS[job_id]["progress"] = 80

        # Extract top locations for high risk (returns list of dicts)
        top_locations = model_server.get_top_locations(classified_df, top_n=5)
        JOBS[job_id]["progress"] = 95

        # Prepare result summary
        result = {
            "counts_sentiment": classified_df["Sentiment"].value_counts().to_dict(),
            "counts_risk": classified_df["Risk_Level"].value_counts().to_dict(),
            "top_locations": top_locations,
            "sample_rows": classified_df.head(10).to_dict(orient="records"),
        }
        JOBS[job_id]["result"] = result
        JOBS[job_id]["status"] = "completed"
        JOBS[job_id]["progress"] = 100
    except Exception as e:
        JOBS[job_id]["status"] = "failed"
        JOBS[job_id]["error"] = str(e)

@app.get("/api/status/{job_id}", response_model=JobStatusResponse)
async def status(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"job_id": job_id, "status": job["status"], "progress": job["progress"], "error": job["error"]}

@app.get("/api/results/{job_id}", response_model=ResultsResponse)
async def results(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "completed":
        raise HTTPException(status_code=400, detail="Job not completed yet")
    return job["result"]