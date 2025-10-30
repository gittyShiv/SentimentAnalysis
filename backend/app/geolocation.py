import spacy
from geopy.geocoders import Nominatim
from collections import Counter
import time
import os

# IMPORTANT: make sure en_core_web_sm is installed before running:
# python -m spacy download en_core_web_sm

nlp = spacy.load("en_core_web_sm")
geolocator = Nominatim(user_agent=os.getenv("GEOPY_USER_AGENT", "reddit-risk-analyzer"))
GEOCODE_CACHE = {}  # simple in-memory cache; in production persist this

def extract_location_from_text(text):
    doc = nlp(text)
    for ent in doc.ents:
        if ent.label_ == "GPE":
            candidate = ent.text
            if candidate in GEOCODE_CACHE:
                return GEOCODE_CACHE[candidate]
            try:
                place = geolocator.geocode(candidate, timeout=10)
                if place:
                    data = {"address": place.address, "lat": place.latitude, "lon": place.longitude, "name": candidate}
                    GEOCODE_CACHE[candidate] = data
                    time.sleep(1)  # be polite with Nominatim
                    return data
            except Exception:
                continue
    return None

def extract_locations_for_dataframe(df, risk_label_names=None, top_n=5):
    risk_label_names = risk_label_names or ["High", "High-Risk", "2"]
    high_df = df[df["Risk_Level"].astype(str).isin(risk_label_names)]
    locations = []
    for _, row in high_df.iterrows():
        loc = extract_location_from_text(row.get("Combined_Text", ""))
        if loc:
            locations.append(loc)
    if not locations:
        return []
    counts = Counter([loc["address"] for loc in locations])
    top = counts.most_common(top_n)
    result = []
    for addr, cnt in top:
        # find one lat/lon for address
        lat = next((l["lat"] for l in locations if l["address"] == addr), None)
        lon = next((l["lon"] for l in locations if l["address"] == addr), None)
        result.append({"address": addr, "count": cnt, "lat": lat, "lon": lon})
    return result