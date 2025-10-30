import os
import pickle
import torch
import pandas as pd
from transformers import DistilBertTokenizer, DistilBertModel
from nltk.sentiment.vader import SentimentIntensityAnalyzer
from typing import List, Dict

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

# Match the DistilBERT classifier architecture you trained with
import torch.nn as nn


class DistilBERTClassifier(nn.Module):
    def __init__(self, num_classes: int):
        super(DistilBERTClassifier, self).__init__()
        self.distilbert = DistilBertModel.from_pretrained("distilbert-base-uncased")
        self.dropout = nn.Dropout(0.3)
        self.fc = nn.Linear(768, num_classes)

    def forward(self, input_ids=None, attention_mask=None):
        # support both calling styles: model(input_ids, attention_mask) and model(**enc)
        if input_ids is None and isinstance(attention_mask, dict):
            enc = attention_mask
            input_ids = enc.get("input_ids", None)
            attention_mask = enc.get("attention_mask", None)
        outputs = self.distilbert(input_ids=input_ids, attention_mask=attention_mask)
        pooled_output = outputs.last_hidden_state[:, 0, :]
        x = self.dropout(pooled_output)
        x = self.fc(x)
        return x


class ModelServer:
    def __init__(self, model_path=None, label_path=None):
        # paths
        model_path = model_path or os.path.join(MODEL_DIR, "distilbert_risk_classifier_new.pth")
        label_path = label_path or os.path.join(MODEL_DIR, "label_encoder.pkl")

        # device
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        # tokenizer
        self.tokenizer = DistilBertTokenizer.from_pretrained("distilbert-base-uncased")

        # sentiment analyzer
        self.sia = SentimentIntensityAnalyzer()

        # load label encoder if provided — used to map numeric predictions to labels
        self.label_encoder = None
        self.label_mapping = {}
        if os.path.exists(label_path):
            try:
                with open(label_path, "rb") as f:
                    self.label_encoder = pickle.load(f)
                # If label_encoder has classes_ attribute (sklearn LabelEncoder), build mapping
                if hasattr(self.label_encoder, "classes_"):
                    self.label_mapping = {i: label for i, label in enumerate(self.label_encoder.classes_)}
            except Exception:
                # ignore and fall back to defaults below
                self.label_encoder = None

        # determine default num_classes
        default_num_classes = len(self.label_mapping) if self.label_mapping else 3

        # load model (handle both full-model and state_dict)
        try:
            loaded = torch.load(model_path, map_location=self.device)
            # If the loaded object is a state_dict (OrderedDict), rebuild the model and load state_dict
            if isinstance(loaded, dict):
                # Create model architecture and load state_dict
                model = DistilBERTClassifier(num_classes=default_num_classes)
                # strip 'module.' prefix if present from DataParallel or other wrappers
                new_state = {}
                for k, v in loaded.items():
                    new_key = k
                    if k.startswith("module."):
                        new_key = k[len("module.") :]
                    new_state[new_key] = v
                model.load_state_dict(new_state, strict=False)
                self.model = model.to(self.device)
                self.model.eval()
            else:
                # loaded is likely a full model object (nn.Module)
                if hasattr(loaded, "to"):
                    self.model = loaded.to(self.device)
                    self.model.eval()
                else:
                    raise RuntimeError("Loaded object is not a torch.nn.Module nor a state_dict.")
        except Exception as exc:
            # Provide clear debugging info and re-raise a helpful error
            raise RuntimeError(
                "Failed to load model. "
                "If you saved only state_dict, the loader rebuilt the model and attempted to load it, "
                "but an error occurred. Ensure the architecture in ModelServer matches the training code. "
                f"Original error: {exc}"
            ) from exc

    def get_vader_sentiment(self, text: str) -> str:
        score = self.sia.polarity_scores(str(text))["compound"]
        if score > 0.2:
            return "Positive"
        elif score < -0.2:
            return "Negative"
        else:
            return "Neutral"

    def predict_risk_batch(self, texts: List[str], batch_size=32) -> List[str]:
        labels = []
        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            enc = self.tokenizer(batch, return_tensors="pt", padding=True, truncation=True, max_length=512)
            enc = {k: v.to(self.device) for k, v in enc.items()}
            with torch.no_grad():
                outputs = self.model(**enc)
            logits = outputs
            # If model returned tuple, pick first element
            if isinstance(logits, tuple):
                logits = logits[0]
            preds = torch.argmax(logits, dim=1).cpu().numpy().tolist()
            for p in preds:
                labels.append(self.label_mapping.get(p, str(p)))
        return labels

    def classify_posts_df(self, df: pd.DataFrame, text_column="Combined_Text", batch_size=32) -> pd.DataFrame:
        df = df.copy()
        # compute sentiment
        df["Sentiment"] = df[text_column].apply(self.get_vader_sentiment)
        # risk: if sentiment positive -> low concern (your rule)
        texts_to_predict = []
        indices_to_predict = []
        for idx, row in df.iterrows():
            if row["Sentiment"] == "Positive":
                df.at[idx, "Risk_Level"] = self.label_mapping.get(0, "Low")
            else:
                indices_to_predict.append(idx)
                texts_to_predict.append(row[text_column])

        if texts_to_predict:
            preds = self.predict_risk_batch(texts_to_predict, batch_size=batch_size)
            for idx, pred in zip(indices_to_predict, preds):
                df.at[idx, "Risk_Level"] = pred

        return df

    def get_top_locations(self, df: pd.DataFrame, top_n=5) -> List[Dict]:
        # geolocation logic is implemented in geolocation.py; import here to avoid circular imports
        from .geolocation import extract_locations_for_dataframe

        return extract_locations_for_dataframe(df, risk_label_names=["High", "High-Risk", "2"], top_n=top_n)