"""
server.py — FastAPI backend for CarValue UK
Serves the trained XGBoost model with /predict and /health endpoints.

Run:  uvicorn server:app --host 0.0.0.0 --port 8000 --reload
"""

import json
import os

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = os.path.dirname(__file__)

# ── Load model artefacts ─────────────────────────────────────
model = joblib.load(os.path.join(BASE_DIR, "model.joblib"))
label_encoders = joblib.load(os.path.join(BASE_DIR, "label_encoders.joblib"))

with open(os.path.join(BASE_DIR, "model_metrics.json")) as f:
    metrics = json.load(f)

FEATURE_COLS = [
    "make", "year", "mileage", "fuel_type", "transmission",
    "body_type", "engine_size", "previous_owners",
    "service_history", "mot_months",
]

# Human-readable feature labels for the chart
FEATURE_LABELS = {
    "make": "Make / Brand",
    "year": "Vehicle Age",
    "mileage": "Mileage",
    "fuel_type": "Fuel Type",
    "transmission": "Transmission",
    "body_type": "Body Type",
    "engine_size": "Engine Size",
    "previous_owners": "Previous Owners",
    "service_history": "Service History",
    "mot_months": "MOT Remaining",
}

app = FastAPI(title="CarValue UK ML API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    make: str = Field(..., example="Volkswagen")
    year: int = Field(..., ge=2000, le=2026, example=2019)
    mileage: int = Field(..., ge=0, le=300000, example=45000)
    fuel_type: str = Field(..., example="Petrol")
    transmission: str = Field(..., example="Manual")
    body_type: str = Field(default="Hatchback", example="Hatchback")
    engine_size: float = Field(default=1.6, ge=0, le=6.0, example=1.6)
    previous_owners: int = Field(default=2, ge=1, le=5, example=2)
    service_history: bool = Field(default=False, example=True)
    mot_months: int = Field(default=6, ge=0, le=12, example=10)


class PredictResponse(BaseModel):
    estimated_value: int
    low_range: int
    high_range: int
    feature_importances: list[dict]
    model_metrics: dict


@app.get("/health")
def health():
    return {"status": "ok", "model": "XGBoost", "features": len(FEATURE_COLS)}


@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    try:
        # Encode the input features
        input_data = {}
        for col in FEATURE_COLS:
            raw_value = getattr(req, col)

            if col in label_encoders:
                le = label_encoders[col]
                # Handle unknown categories gracefully
                if raw_value not in le.classes_:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Unknown {col}: '{raw_value}'. "
                               f"Valid: {list(le.classes_)}"
                    )
                input_data[col] = le.transform([raw_value])[0]
            elif col == "service_history":
                input_data[col] = int(raw_value)
            else:
                input_data[col] = raw_value

        # Build feature array in correct order
        features = np.array([[input_data[c] for c in FEATURE_COLS]])

        # Predict
        prediction = model.predict(features)[0]
        estimated = int(max(round(prediction / 100) * 100, 500))

        # Feature importances with human-readable labels
        importances = model.feature_importances_
        feat_imp = []
        for feat, imp in sorted(zip(FEATURE_COLS, importances),
                                key=lambda x: x[1], reverse=True):
            feat_imp.append({
                "feature": feat,
                "label": FEATURE_LABELS.get(feat, feat),
                "importance": round(float(imp), 4),
                "percentage": round(float(imp) * 100, 1),
            })

        return PredictResponse(
            estimated_value=estimated,
            low_range=int(estimated * 0.9),
            high_range=int(estimated * 1.1),
            feature_importances=feat_imp,
            model_metrics={
                "mae": metrics["test_mae"],
                "rmse": metrics["test_rmse"],
                "r2": metrics["test_r2"],
                "cv_r2": metrics["cv_r2_mean"],
            },
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
