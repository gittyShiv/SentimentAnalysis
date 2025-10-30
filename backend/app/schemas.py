from pydantic import BaseModel
from typing import List, Optional

class StartRequest(BaseModel):
    n_posts: int = 300
    subreddits: Optional[List[str]] = None
    keywords: Optional[List[str]] = None

class JobStatusResponse(BaseModel):
    job_id: str
    status: str
    progress: int
    error: Optional[str] = None

class ResultsResponse(BaseModel):
    counts_sentiment: dict
    counts_risk: dict
    top_locations: list
    sample_rows: list