import os
import pandas as pd
import praw
import time
from typing import List, Optional

# Reads Reddit credentials from env vars
REDDIT_CLIENT_ID = os.getenv("REDDIT_CLIENT_ID")
REDDIT_CLIENT_SECRET = os.getenv("REDDIT_CLIENT_SECRET")
REDDIT_USER_AGENT = os.getenv("REDDIT_USER_AGENT", "RedditRiskAnalyzer/0.1")

DEFAULT_SUBREDDITS = ["depression", "mentalhealth", "addiction", "suicidewatch"]
DEFAULT_KEYWORDS = ["depressed", "hopeless", "numb", "empty", "worthless", "suicidal", "self-harm", "overwhelmed", "anxious", "panic attack", "addiction"]

def fetch_reddit_data_with_limit(limit: int = 300, subreddits: Optional[List[str]] = None, keywords: Optional[List[str]] = None) -> pd.DataFrame:
    subreddits = subreddits or DEFAULT_SUBREDDITS
    keywords = [k.lower() for k in (keywords or DEFAULT_KEYWORDS)]

    if not REDDIT_CLIENT_ID or not REDDIT_CLIENT_SECRET:
        raise RuntimeError("Missing Reddit credentials. Set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET env variables.")

    reddit = praw.Reddit(client_id=REDDIT_CLIENT_ID, client_secret=REDDIT_CLIENT_SECRET, user_agent=REDDIT_USER_AGENT)

    rows = []
    count = 0
    for sub in subreddits:
        for post in reddit.subreddit(sub).new(limit=1000):
            title = post.title or ""
            selftext = post.selftext or ""
            lowertext = (title + " " + selftext).lower()
            if any(k in lowertext for k in keywords):
                rows.append({
                    "ID": post.id,
                    "Timestamp": post.created_utc,
                    "Title": title,
                    "Content": selftext,
                    "Upvotes": post.score,
                    "Comments": post.num_comments,
                    "URL": f"https://reddit.com{post.permalink}"
                })
                count += 1
            if count >= limit:
                break
        if count >= limit:
            break
        time.sleep(1)
    df = pd.DataFrame(rows)
    # minimal cleaning: create Combined_Text column
    df["Cleaned_Title"] = df["Title"].fillna("").str.lower()
    df["Cleaned_Content"] = df["Content"].fillna("").str.lower()
    df["Combined_Text"] = df["Cleaned_Title"] + " " + df["Cleaned_Content"]
    return df