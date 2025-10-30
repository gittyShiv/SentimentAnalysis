"""
Simple script to verify that the model, tokenizer and label encoder load correctly.
Place your model and label_encoder in backend/app/models/ before running.
Usage:
  (venv) $ python backend/app/check_model_load.py
"""
import os
import pickle
import torch
from transformers import DistilBertTokenizer

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
MODEL_PATH = os.path.join(MODEL_DIR, "distilbert_risk_classifier_new.pth")
LABEL_PATH = os.path.join(MODEL_DIR, "label_encoder.pkl")

def main():
    print("Checking model files in:", MODEL_DIR)
    print("Model path:", MODEL_PATH)
    print("Label encoder path:", LABEL_PATH)
    if not os.path.exists(MODEL_PATH):
        print("ERROR: model file not found. Place distilbert_risk_classifier_new.pth in backend/app/models/")
        return
    if not os.path.exists(LABEL_PATH):
        print("WARNING: label_encoder.pkl not found. If your model saved label mapping separately, add it to backend/app/models/")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print("Using device:", device)
    try:
        print("Loading tokenizer...")
        tokenizer = DistilBertTokenizer.from_pretrained("distilbert-base-uncased")
        print("Tokenizer loaded. Vocab size:", len(tokenizer))
    except Exception as e:
        print("Tokenizer load failed:", e)
        return
    try:
        print("Loading PyTorch model (torch.load)... this may take a moment")
        model = torch.load(MODEL_PATH, map_location=device)
        model.to(device)
        model.eval()
        print("Model loaded. Type:", type(model))
    except Exception as e:
        print("Model load failed:", e)
        print("If you only have a state_dict, you need to provide the model class and load_state_dict instead.")
        return
    if os.path.exists(LABEL_PATH):
        try:
            with open(LABEL_PATH, "rb") as f:
                le = pickle.load(f)
            print("Label encoder loaded. Classes:", getattr(le, "classes_", "N/A"))
        except Exception as e:
            print("Label encoder load failed:", e)

    # quick inference smoke test (empty input or short sample)
    try:
        sample = "I feel hopeless and think about harming myself."
        enc = tokenizer([sample], return_tensors="pt", padding=True, truncation=True, max_length=128)
        enc = {k: v.to(device) for k, v in enc.items()}
        # Some saved models accept (input_ids, attention_mask) or a dict - try both
        try:
            out = model(**enc)
        except TypeError:
            out = model(enc["input_ids"], enc["attention_mask"])
        print("Inference ran. Output type:", type(out))
    except Exception as e:
        print("Inference failed:", e)

if __name__ == "__main__":
    main()