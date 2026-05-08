"""
server.py — FastAPI backend for CarValue UK
Serves the trained XGBoost model with /predict and /health endpoints.
Also serves the static frontend and proxies MOT API calls.

Run:  uvicorn server:app --host 0.0.0.0 --port 8000 --reload
"""

import json
import os
import time

import httpx
import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

BASE_DIR = os.path.dirname(__file__)
FRONTEND_DIR = os.path.join(os.path.dirname(BASE_DIR), "frontend")

# load the trained models
model = joblib.load(os.path.join(BASE_DIR, "model.joblib"))
label_encoders = joblib.load(os.path.join(BASE_DIR, "label_encoders.joblib"))

with open(os.path.join(BASE_DIR, "model_metrics.json")) as f:
    metrics = json.load(f)

# Insurance model
insurance_model = joblib.load(os.path.join(BASE_DIR, "insurance_model.joblib"))
insurance_encoders = joblib.load(os.path.join(BASE_DIR, "insurance_encoders.joblib"))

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

# MOT API settings
MOT_CLIENT_ID = os.getenv("MOT_CLIENT_ID", "273d3516-e998-4956-96f9-0be0439f2d81")
MOT_CLIENT_SECRET = os.getenv("MOT_CLIENT_SECRET", ".1j8Q~GO.MfShDdX4M97CyM4oUYMP0MLbhtdlbfn")
MOT_API_KEY = os.getenv("MOT_API_KEY", "bpv68rOYgY4Jnsu5tg3s64piPJKFl6GK999xilqg")
MOT_SCOPE = os.getenv("MOT_SCOPE", "https://tapi.dvsa.gov.uk/.default")
MOT_TOKEN_URL = os.getenv("MOT_TOKEN_URL", "https://login.microsoftonline.com/a455b827-244f-4c97-b5b4-ce5d13b4d00c/oauth2/v2.0/token")
MOT_API_BASE = os.getenv("MOT_API_BASE", "https://history.mot.api.gov.uk/v1/trade/vehicles/registration")

_cached_token = {"token": None, "expires_at": 0}


# gets a token to talk to the MOT API (keeps it cached)
async def _get_mot_token() -> str:
    """Obtain or return cached OAuth token for MOT API."""
    if _cached_token["token"] and time.time() < _cached_token["expires_at"] - 60:
        return _cached_token["token"]

    async with httpx.AsyncClient() as client:
        resp = await client.post(MOT_TOKEN_URL, data={
            "grant_type": "client_credentials",
            "client_id": MOT_CLIENT_ID,
            "client_secret": MOT_CLIENT_SECRET,
            "scope": MOT_SCOPE,
        })
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail="Failed to obtain MOT OAuth token")
    data = resp.json()
    _cached_token["token"] = data["access_token"]
    _cached_token["expires_at"] = time.time() + data.get("expires_in", 3600)
    return _cached_token["token"]


app = FastAPI(title="CarValue UK ML API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# what the frontend sends us when asking for a price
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


# what we send back to the frontend
class PredictResponse(BaseModel):
    estimated_value: int
    low_range: int
    high_range: int
    feature_importances: list[dict]
    model_metrics: dict


# quick check to see if the server is running
@app.get("/health")
def health():
    return {"status": "ok", "model": "XGBoost", "features": len(FEATURE_COLS)}


# takes car details and returns a predicted price
@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    try:
        # Encode the input features
        input_data = {}
        for col in FEATURE_COLS:
            raw_value = getattr(req, col)

            if col in label_encoders:
                le = label_encoders[col]
                # Handle unknown categories — use closest match or default
                if raw_value not in le.classes_:
                    if col == "make":
                        # Map common UK makes to closest trained equivalent
                        make_fallback = {
                            "Honda": "Toyota", "Nissan": "Toyota", "Mazda": "Toyota",
                            "Kia": "Hyundai", "SEAT": "Volkswagen", "Cupra": "Volkswagen",
                            "Peugeot": "Vauxhall", "Citroen": "Vauxhall", "Renault": "Vauxhall",
                            "Fiat": "Vauxhall", "Volvo": "Skoda", "Land Rover": "BMW",
                            "Jaguar": "BMW", "Mini": "BMW", "Porsche": "Audi",
                            "Lexus": "Mercedes-Benz", "DS": "Vauxhall",
                        }
                        raw_value = make_fallback.get(raw_value, "Ford")  # Ford as general default
                    else:
                        raw_value = le.classes_[0]  # default to first known class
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
                "mae": metrics["mae"],
                "rmse": metrics["rmse"],
                "r2": metrics["r2_score"],
                "cv_r2": metrics["cv_r2_mean"],
            },
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# what the frontend sends when asking for insurance
class InsuranceRequest(BaseModel):
    make: str = Field(..., example="Ford")
    engine_size: float = Field(..., ge=0.5, le=6.0, example=1.6)
    fuel_type: str = Field(..., example="Petrol")
    body_type: str = Field(default="Hatchback", example="Hatchback")
    value: int = Field(..., ge=1000, le=100000, example=14000)
    age: int = Field(default=3, ge=0, le=30, example=3)
    driver_age: int = Field(default=25, ge=17, le=80, example=25)


# predicts the insurance group and gives a rough premium
@app.post("/predict-insurance")
def predict_insurance(req: InsuranceRequest):
    """Predict ABI insurance group (1-50) using XGBoost model."""
    try:
        input_data = {}
        for col in ["make", "engine_size", "fuel_type", "body_type", "value", "age", "driver_age"]:
            raw_value = getattr(req, col)
            if col in insurance_encoders:
                le = insurance_encoders[col]
                if raw_value not in le.classes_:
                    if col == "make":
                        make_fallback = {
                            "Honda": "Toyota", "Nissan": "Toyota", "Mazda": "Toyota",
                            "Kia": "Hyundai", "SEAT": "Volkswagen", "Cupra": "Volkswagen",
                            "Peugeot": "Vauxhall", "Citroen": "Vauxhall", "Renault": "Vauxhall",
                            "Fiat": "Vauxhall", "Volvo": "Skoda", "Land Rover": "BMW",
                            "Jaguar": "BMW", "Mini": "BMW", "Porsche": "Audi",
                            "Lexus": "Mercedes-Benz",
                        }
                        raw_value = make_fallback.get(raw_value, "Ford")
                    else:
                        raw_value = le.classes_[0]
                input_data[col] = le.transform([raw_value])[0]
            else:
                input_data[col] = raw_value

        features = np.array([[input_data[c] for c in ["make", "engine_size", "fuel_type", "body_type", "value", "age", "driver_age"]]])
        group = int(max(2, min(50, round(insurance_model.predict(features)[0]))))

        # Estimate annual premium from group
        base_premium = 200 + (group * 25)
        driver_multiplier = {17: 2.8, 18: 2.6, 19: 2.4, 20: 2.2, 21: 2.0, 22: 1.8, 23: 1.6, 24: 1.4, 25: 1.2}.get(req.driver_age, max(0.8, 1.0 - (req.driver_age - 30) * 0.01))
        premium = int(base_premium * driver_multiplier)

        return {
            "insurance_group": group,
            "estimated_annual_premium": premium,
            "estimated_monthly_premium": round(premium / 12),
            "risk_band": "Very Low" if group <= 10 else "Low" if group <= 20 else "Medium" if group <= 30 else "High" if group <= 40 else "Very High",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# looks up a car's MOT history from the gov API
@app.get("/mot/{registration}")
async def mot_lookup(registration: str):
    """Proxy MOT history lookup via DVSA API."""
    clean_reg = registration.replace(" ", "").upper()
    if len(clean_reg) < 2:
        raise HTTPException(status_code=400, detail="Invalid registration")

    token = await _get_mot_token()
    url = f"{MOT_API_BASE}/{clean_reg}"

    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers={
            "Authorization": f"Bearer {token}",
            "x-api-key": MOT_API_KEY,
            "Accept": "application/json",
        })

    if resp.status_code == 404:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if resp.status_code != 200:
        raise HTTPException(status_code=resp.status_code, detail="MOT API error")

    return resp.json()


# serve the frontend files
@app.get("/")
def serve_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))


@app.get("/financial")
def serve_financial():
    return FileResponse(os.path.join(FRONTEND_DIR, "financial.html"))


@app.get("/costs")
def serve_costs():
    return FileResponse(os.path.join(FRONTEND_DIR, "costs.html"))


@app.get("/compare")
def serve_compare():
    return FileResponse(os.path.join(FRONTEND_DIR, "compare.html"))


@app.get("/explore")
def serve_explore():
    return FileResponse(os.path.join(FRONTEND_DIR, "explore.html"))


# Mount static assets (css, js) — must be AFTER route definitions
app.mount("/css", StaticFiles(directory=os.path.join(FRONTEND_DIR, "css")), name="css")
app.mount("/js", StaticFiles(directory=os.path.join(FRONTEND_DIR, "js")), name="js")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
