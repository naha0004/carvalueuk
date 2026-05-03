"""
train_model.py — Train XGBoost model on UK used car data
with proper cross-validation, outlier removal, and feature importance extraction.

Produces:
  - model.joblib          → serialised XGBoost model
  - label_encoders.joblib → fitted LabelEncoders for categorical columns
  - model_metrics.json    → MAE, RMSE, R², feature importances
"""

import json
import os
import warnings

import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor

warnings.filterwarnings("ignore")

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, "uk_used_cars.csv")

FEATURE_COLS = [
    "make", "year", "mileage", "fuel_type", "transmission",
    "body_type", "engine_size", "previous_owners",
    "service_history", "mot_months",
]
TARGET = "price"

CATEGORICAL_COLS = ["make", "fuel_type", "transmission", "body_type"]


def remove_outliers_iqr(df: pd.DataFrame, column: str, factor: float = 1.5) -> pd.DataFrame:
    """Remove outliers using IQR method — standard approach referenced in report."""
    Q1 = df[column].quantile(0.25)
    Q3 = df[column].quantile(0.75)
    IQR = Q3 - Q1
    lower = Q1 - factor * IQR
    upper = Q3 + factor * IQR
    before = len(df)
    df = df[(df[column] >= lower) & (df[column] <= upper)]
    removed = before - len(df)
    print(f"  IQR outlier removal ({column}): removed {removed} rows "
          f"(kept {lower:.0f}–{upper:.0f})")
    return df


def train():
    print("=" * 60)
    print("CarValue UK — XGBoost Model Training")
    print("=" * 60)

    # ── Load data ─────────────────────────────────────────────
    df = pd.read_csv(DATA_PATH)
    print(f"\nLoaded {len(df)} rows from {DATA_PATH}")
    print(f"Columns: {list(df.columns)}")

    # ── Outlier removal (IQR) ────────────────────────────────
    print("\n--- Outlier Removal ---")
    initial_count = len(df)
    df = remove_outliers_iqr(df, "price")
    df = remove_outliers_iqr(df, "mileage")
    print(f"  Total removed: {initial_count - len(df)} rows "
          f"({(initial_count - len(df)) / initial_count * 100:.1f}%)")

    # ── Encode categoricals ──────────────────────────────────
    print("\n--- Encoding Categoricals ---")
    label_encoders = {}
    for col in CATEGORICAL_COLS:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col])
        label_encoders[col] = le
        print(f"  {col}: {len(le.classes_)} classes → {list(le.classes_)}")

    # ── Split ────────────────────────────────────────────────
    X = df[FEATURE_COLS]
    y = df[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    print(f"\nTrain: {len(X_train)} | Test: {len(X_test)}")

    # ── Train XGBoost ────────────────────────────────────────
    print("\n--- Training XGBoost ---")
    model = XGBRegressor(
        n_estimators=300,
        max_depth=7,
        learning_rate=0.08,
        subsample=0.8,
        colsample_bytree=0.8,
        min_child_weight=5,
        reg_alpha=0.1,
        reg_lambda=1.0,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    # ── Evaluate on test set ─────────────────────────────────
    y_pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    r2 = r2_score(y_test, y_pred)

    print(f"\n--- Test Set Results ---")
    print(f"  MAE:  £{mae:,.0f}")
    print(f"  RMSE: £{rmse:,.0f}")
    print(f"  R²:   {r2:.4f}")

    # ── 5-Fold Cross-Validation ──────────────────────────────
    print("\n--- 5-Fold Cross-Validation ---")
    cv_scores = cross_val_score(
        XGBRegressor(
            n_estimators=300, max_depth=7, learning_rate=0.08,
            subsample=0.8, colsample_bytree=0.8,
            min_child_weight=5, random_state=42, n_jobs=-1,
        ),
        X, y, cv=5, scoring="r2"
    )
    print(f"  CV R² scores: {[f'{s:.4f}' for s in cv_scores]}")
    print(f"  CV R² mean:   {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    cv_mae_scores = -cross_val_score(
        XGBRegressor(
            n_estimators=300, max_depth=7, learning_rate=0.08,
            subsample=0.8, colsample_bytree=0.8,
            min_child_weight=5, random_state=42, n_jobs=-1,
        ),
        X, y, cv=5, scoring="neg_mean_absolute_error"
    )
    print(f"  CV MAE scores: {[f'£{s:,.0f}' for s in cv_mae_scores]}")
    print(f"  CV MAE mean:   £{cv_mae_scores.mean():,.0f}")

    # ── Feature Importances ──────────────────────────────────
    print("\n--- Feature Importances ---")
    importances = model.feature_importances_
    feat_imp = {}
    for feat, imp in sorted(zip(FEATURE_COLS, importances),
                            key=lambda x: x[1], reverse=True):
        feat_imp[feat] = round(float(imp), 4)
        print(f"  {feat:20s} {imp:.4f} ({imp * 100:.1f}%)")

    # ── Save model & artefacts ───────────────────────────────
    model_path = os.path.join(BASE_DIR, "model.joblib")
    encoders_path = os.path.join(BASE_DIR, "label_encoders.joblib")
    metrics_path = os.path.join(BASE_DIR, "model_metrics.json")

    joblib.dump(model, model_path)
    joblib.dump(label_encoders, encoders_path)

    metrics = {
        "test_mae": round(mae, 2),
        "test_rmse": round(rmse, 2),
        "test_r2": round(r2, 4),
        "cv_r2_mean": round(float(cv_scores.mean()), 4),
        "cv_r2_std": round(float(cv_scores.std()), 4),
        "cv_mae_mean": round(float(cv_mae_scores.mean()), 2),
        "feature_importances": feat_imp,
        "n_train": len(X_train),
        "n_test": len(X_test),
        "n_total_after_cleaning": len(df),
    }
    with open(metrics_path, "w") as f:
        json.dump(metrics, f, indent=2)

    print(f"\n--- Saved ---")
    print(f"  Model:    {model_path}")
    print(f"  Encoders: {encoders_path}")
    print(f"  Metrics:  {metrics_path}")
    print("=" * 60)


if __name__ == "__main__":
    train()
