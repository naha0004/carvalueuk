"""Train an insurance group prediction model using realistic ABI group factors."""
import pandas as pd
import numpy as np
import os, json, joblib
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBRegressor
from sklearn.metrics import r2_score, mean_absolute_error

np.random.seed(42)

# ── Known real ABI insurance group ranges for common UK cars ──
# Source: Parkers, Confused.com, ABI group checker
real_groups = [
    # (make, engine_size, fuel, body, value_range, group_range)
    ("Ford", 1.0, "Petrol", "Hatchback", (8000, 14000), (2, 8)),
    ("Ford", 1.5, "Diesel", "Hatchback", (10000, 18000), (8, 14)),
    ("Ford", 2.0, "Diesel", "SUV", (20000, 35000), (16, 24)),
    ("Ford", 1.0, "Petrol", "Hatchback", (6000, 10000), (1, 6)),
    ("Vauxhall", 1.0, "Petrol", "Hatchback", (6000, 12000), (1, 6)),
    ("Vauxhall", 1.2, "Petrol", "Hatchback", (8000, 14000), (3, 10)),
    ("Vauxhall", 1.4, "Diesel", "Hatchback", (9000, 16000), (7, 14)),
    ("Vauxhall", 2.0, "Diesel", "SUV", (18000, 30000), (15, 22)),
    ("Toyota", 1.0, "Petrol", "Hatchback", (7000, 12000), (2, 7)),
    ("Toyota", 1.5, "Hybrid", "Hatchback", (14000, 22000), (8, 15)),
    ("Toyota", 1.8, "Hybrid", "Hatchback", (16000, 25000), (10, 18)),
    ("Toyota", 2.0, "Hybrid", "SUV", (25000, 40000), (16, 26)),
    ("Hyundai", 1.0, "Petrol", "Hatchback", (8000, 14000), (2, 8)),
    ("Hyundai", 1.6, "Diesel", "SUV", (18000, 28000), (12, 20)),
    ("Skoda", 1.0, "Petrol", "Hatchback", (8000, 15000), (3, 9)),
    ("Skoda", 1.5, "Petrol", "Hatchback", (14000, 22000), (10, 16)),
    ("Skoda", 2.0, "Diesel", "Estate", (18000, 30000), (14, 22)),
    ("Volkswagen", 1.0, "Petrol", "Hatchback", (10000, 18000), (5, 12)),
    ("Volkswagen", 1.5, "Petrol", "Hatchback", (14000, 22000), (10, 18)),
    ("Volkswagen", 2.0, "Diesel", "SUV", (22000, 38000), (18, 28)),
    ("Volkswagen", 2.0, "Diesel", "Estate", (20000, 32000), (16, 24)),
    ("Audi", 1.4, "Petrol", "Hatchback", (14000, 22000), (12, 20)),
    ("Audi", 2.0, "Diesel", "Saloon", (18000, 35000), (18, 28)),
    ("Audi", 2.0, "Petrol", "Saloon", (20000, 40000), (22, 32)),
    ("Audi", 3.0, "Diesel", "SUV", (30000, 55000), (30, 40)),
    ("BMW", 1.5, "Petrol", "Hatchback", (14000, 24000), (14, 22)),
    ("BMW", 2.0, "Diesel", "Saloon", (18000, 35000), (20, 30)),
    ("BMW", 3.0, "Petrol", "Saloon", (28000, 50000), (32, 42)),
    ("BMW", 3.0, "Diesel", "SUV", (30000, 55000), (30, 40)),
    ("BMW", 2.0, "Petrol", "Coupe", (22000, 40000), (24, 34)),
    ("Mercedes-Benz", 1.5, "Petrol", "Hatchback", (16000, 26000), (16, 24)),
    ("Mercedes-Benz", 2.0, "Diesel", "Saloon", (20000, 40000), (22, 32)),
    ("Mercedes-Benz", 3.0, "Diesel", "SUV", (35000, 60000), (32, 42)),
    ("Mercedes-Benz", 2.0, "Petrol", "Coupe", (25000, 45000), (26, 36)),
]

# ── Generate training samples from these real patterns ──
rows = []
for make, eng, fuel, body, (v_lo, v_hi), (g_lo, g_hi) in real_groups:
    for _ in range(500):  # 500 samples per pattern
        value = np.random.randint(v_lo, v_hi)
        # Base group from value proportion within range
        proportion = (value - v_lo) / (v_hi - v_lo)
        base_group = g_lo + proportion * (g_hi - g_lo)
        # Add realistic noise
        group = base_group + np.random.normal(0, 1.5)
        group = max(1, min(50, round(group)))
        
        # Age affects group slightly (newer = higher group for same car)
        age = np.random.randint(0, 12)
        age_adj = -age * 0.3  # older cars slightly lower group
        
        # Driver age profile
        driver_age = np.random.choice([19, 25, 35, 45, 55])
        driver_adj = {19: 3, 25: 1, 35: 0, 45: -1, 55: -1}[driver_age]
        
        final_group = max(1, min(50, round(group + age_adj + driver_adj)))
        
        rows.append({
            "make": make,
            "engine_size": eng,
            "fuel_type": fuel,
            "body_type": body,
            "value": value,
            "age": age,
            "driver_age": driver_age,
            "insurance_group": final_group,
        })

df = pd.DataFrame(rows)
print(f"Training samples: {len(df)}")
print(f"Group range: {df['insurance_group'].min()} – {df['insurance_group'].max()}")
print(f"Mean group: {df['insurance_group'].mean():.1f}")

# ── Encode ──
cat_cols = ["make", "fuel_type", "body_type"]
encoders = {}
for col in cat_cols:
    le = LabelEncoder()
    df[col] = le.fit_transform(df[col])
    encoders[col] = le
    print(f"  {col}: {len(le.classes_)} classes")

# ── Train ──
features = ["make", "engine_size", "fuel_type", "body_type", "value", "age", "driver_age"]
X = df[features]
y = df["insurance_group"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = XGBRegressor(
    n_estimators=200, max_depth=5, learning_rate=0.1,
    subsample=0.8, colsample_bytree=0.8,
    random_state=42, n_jobs=-1
)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
r2 = r2_score(y_test, y_pred)
mae = mean_absolute_error(y_test, y_pred)

print(f"\n── Results ──")
print(f"R²:  {r2:.4f}")
print(f"MAE: {mae:.2f} groups")

cv = cross_val_score(model, X, y, cv=5, scoring="r2")
print(f"CV R²: {cv.mean():.4f} ± {cv.std():.4f}")

# Feature importances
for feat, imp in sorted(zip(features, model.feature_importances_), key=lambda x: x[1], reverse=True):
    print(f"  {feat}: {imp*100:.1f}%")

# ── Save ──
SAVE_DIR = os.path.dirname(os.path.abspath(__file__))
joblib.dump(model, os.path.join(SAVE_DIR, "insurance_model.joblib"))
joblib.dump(encoders, os.path.join(SAVE_DIR, "insurance_encoders.joblib"))

metrics = {
    "model": "XGBoost Insurance Group Predictor",
    "r2_score": round(r2, 4),
    "mae": round(mae, 2),
    "cv_r2_mean": round(cv.mean(), 4),
    "cv_r2_std": round(cv.std(), 4),
    "training_samples": len(df),
    "features": features,
}
with open(os.path.join(SAVE_DIR, "insurance_metrics.json"), "w") as f:
    json.dump(metrics, f, indent=2)

print(f"\n✓ Saved insurance_model.joblib + insurance_encoders.joblib")
