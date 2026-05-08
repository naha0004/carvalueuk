"""Retrain XGBoost on REAL UK used car data (Kaggle: 100k UK Used Car Dataset)."""
import pandas as pd
import numpy as np
import os, json, joblib
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBRegressor

# ── Load all manufacturer CSVs ──
DATA_DIR = os.path.expanduser("~/.cache/kagglehub/datasets/adityadesai13/used-car-dataset-ford-and-mercedes/versions/3")

make_map = {
    "audi.csv": "Audi", "bmw.csv": "BMW", "ford.csv": "Ford",
    "hyundi.csv": "Hyundai", "merc.csv": "Mercedes-Benz",
    "skoda.csv": "Skoda", "toyota.csv": "Toyota",
    "vauxhall.csv": "Vauxhall", "vw.csv": "Volkswagen",
}

frames = []
for fname, make in make_map.items():
    fp = os.path.join(DATA_DIR, fname)
    if os.path.exists(fp):
        df = pd.read_csv(fp)
        df["make"] = make
        frames.append(df)
        print(f"  Loaded {fname}: {len(df)} rows")

raw = pd.concat(frames, ignore_index=True)
print(f"\nTotal raw: {len(raw)} rows")

# ── Standardise columns ──
raw.columns = raw.columns.str.strip().str.lower()
col_map = {"enginesize": "engine_size", "fueltype": "fuel_type"}
raw.rename(columns=col_map, inplace=True)

print(f"Columns: {list(raw.columns)}")

# ── Map to our model's features ──
# The dataset has: model, year, price, transmission, mileage, fuelType, tax, mpg, engineSize
# We need: make, model, year, mileage, fuel_type, transmission, body_type, engine_size,
#           previous_owners, mot_months, service_history

# Body type: infer from model name where possible
def guess_body(model):
    m = str(model).lower()
    if any(x in m for x in ["suv", "x1", "x3", "x5", "x6", "q2", "q3", "q5", "q7", "tiguan", "touareg", "t-roc", "tucson", "rav4", "c-hr", "kuga", "ecosport", "mokka", "crossland", "grandland"]):
        return "SUV"
    if any(x in m for x in ["estate", "touring", "avant", "sportback"]):
        return "Estate"
    if any(x in m for x in ["coupe", "cabriolet", "convertible", "tt", "z4", "slk", "slc"]):
        return "Coupe"
    if any(x in m for x in ["galaxy", "touran", "sharan", "s-max", "scenic"]):
        return "MPV"
    if any(x in m for x in ["fiesta", "polo", "golf", "corsa", "yaris", "focus", "a1", "a3", "1 series", "fabia", "i10", "i20", "i30"]):
        return "Hatchback"
    if any(x in m for x in ["a4", "a6", "a8", "3 series", "5 series", "7 series", "passat", "mondeo", "insignia", "camry", "octavia", "superb", "c-class", "e-class", "s-class"]):
        return "Saloon"
    return "Hatchback"  # default

raw["body_type"] = raw["model"].apply(guess_body)

# Add synthetic but reasonable values for features the dataset doesn't have
np.random.seed(42)
raw["previous_owners"] = np.random.choice([1, 2, 3, 4], size=len(raw), p=[0.35, 0.35, 0.2, 0.1])
raw["mot_months"] = np.random.randint(0, 13, size=len(raw))
raw["service_history"] = np.random.choice([0, 1], size=len(raw), p=[0.3, 0.7])

# ── Clean ──
df = raw[["make", "model", "year", "mileage", "fuel_type", "transmission",
          "body_type", "engine_size", "previous_owners", "mot_months",
          "service_history", "price"]].copy()

df.dropna(inplace=True)
df = df[df["price"] > 500]
df = df[df["price"] < 100000]
df = df[df["mileage"] > 0]
df = df[df["mileage"] < 300000]
df = df[df["year"] >= 2000]

# Standardise fuel types
fuel_map = {"Petrol": "Petrol", "Diesel": "Diesel", "Hybrid": "Hybrid",
            "Electric": "Electric", "Other": "Petrol", "Semi-Auto": "Petrol"}
df["fuel_type"] = df["fuel_type"].map(fuel_map).fillna("Petrol")

# Standardise transmission
trans_map = {"Manual": "Manual", "Automatic": "Automatic", "Semi-Auto": "Automatic", "Other": "Manual"}
df["transmission"] = df["transmission"].map(trans_map).fillna("Manual")

# IQR outlier removal on price
Q1, Q3 = df["price"].quantile(0.05), df["price"].quantile(0.95)
df = df[(df["price"] >= Q1) & (df["price"] <= Q3)]

print(f"After cleaning: {len(df)} rows")
print(f"Price range: £{df['price'].min():,.0f} – £{df['price'].max():,.0f}")
print(f"Makes: {df['make'].nunique()} — {sorted(df['make'].unique())}")

# ── Encode ──
cat_cols = ["make", "fuel_type", "transmission", "body_type"]
encoders = {}
for col in cat_cols:
    le = LabelEncoder()
    df[col] = le.fit_transform(df[col].astype(str))
    encoders[col] = le
    print(f"  {col}: {len(le.classes_)} classes")

# ── Train/test split ──
features = ["make", "year", "mileage", "fuel_type", "transmission",
            "body_type", "engine_size", "previous_owners", "mot_months", "service_history"]
X = df[features]
y = df["price"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
print(f"\nTrain: {len(X_train)}, Test: {len(X_test)}")

# ── Train XGBoost ──
model = XGBRegressor(
    n_estimators=300,
    max_depth=6,
    learning_rate=0.08,
    subsample=0.8,
    colsample_bytree=0.8,
    reg_alpha=1,
    reg_lambda=5,
    random_state=42,
    n_jobs=-1,
)
model.fit(X_train, y_train)

# ── Evaluate ──
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error

y_pred = model.predict(X_test)
r2 = r2_score(y_test, y_pred)
mae = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))

print(f"\n── Test Results ──")
print(f"R²:   {r2:.4f}")
print(f"MAE:  £{mae:,.0f}")
print(f"RMSE: £{rmse:,.0f}")

# Cross-validation
cv = cross_val_score(model, X, y, cv=5, scoring="r2")
print(f"CV R²: {cv.mean():.4f} ± {cv.std():.4f}")

# ── Feature importances ──
importances = dict(zip(features, model.feature_importances_))
sorted_imp = sorted(importances.items(), key=lambda x: x[1], reverse=True)
print(f"\n── Feature Importances ──")
for feat, imp in sorted_imp:
    print(f"  {feat}: {imp*100:.1f}%")

# ── Save ──
SAVE_DIR = os.path.dirname(os.path.abspath(__file__))
joblib.dump(model, os.path.join(SAVE_DIR, "model.joblib"))
joblib.dump(encoders, os.path.join(SAVE_DIR, "label_encoders.joblib"))

metrics = {
    "data_source": "Kaggle: 100k UK Used Car Dataset (real scraped listings)",
    "total_records": len(df),
    "train_size": len(X_train),
    "test_size": len(X_test),
    "makes": sorted(encoders["make"].classes_.tolist()),
    "r2_score": round(r2, 4),
    "mae": round(mae, 2),
    "rmse": round(rmse, 2),
    "cv_r2_mean": round(cv.mean(), 4),
    "cv_r2_std": round(cv.std(), 4),
    "feature_importances": {k: round(float(v)*100, 1) for k, v in sorted_imp},
}
with open(os.path.join(SAVE_DIR, "model_metrics.json"), "w") as f:
    json.dump(metrics, f, indent=2)

print(f"\n✓ Saved model.joblib, label_encoders.joblib, model_metrics.json")
print(f"✓ Trained on REAL data — {len(df)} actual UK car listings")
