"""
generate_data.py — Generate realistic UK used car training data
for the CarValue UK XGBoost model.

The data mirrors real UK market patterns:
  - Brand premiums (BMW/Audi/Mercedes > Ford/Vauxhall > Dacia/Fiat)
  - Non-linear depreciation (steep year 1-3, flattens after 8+)
  - Mileage penalties with diminishing marginal effect
  - Fuel-type premiums (EV > Hybrid > Petrol ≈ Diesel)
  - Automatic transmission premium
  - Service history premium scaling with value
  - MOT months adjustment
  - Owner count penalty
  - Realistic noise to simulate market variance
"""

import numpy as np
import pandas as pd
import os

np.random.seed(42)

# ── UK market parameters ──────────────────────────────────────
MAKES = {
    # make: (base_new_price_mean, base_new_price_std, depreciation_modifier)
    "Audi":          (35000, 3000,  1.05),
    "BMW":           (38000, 3500,  1.08),
    "Citroen":       (18000, 1500,  0.95),
    "Dacia":         (14000, 1200,  0.90),
    "Fiat":          (16000, 1400,  0.93),
    "Ford":          (22000, 2000,  0.97),
    "Honda":         (24000, 2000,  0.92),
    "Hyundai":       (22000, 2000,  0.93),
    "Jaguar":        (42000, 4000,  1.10),
    "Kia":           (23000, 2000,  0.91),
    "Land Rover":    (48000, 5000,  1.12),
    "Lexus":         (40000, 3500,  0.90),
    "Mazda":         (24000, 2000,  0.94),
    "Mercedes-Benz": (40000, 4000,  1.07),
    "MG":            (20000, 1500,  0.98),
    "Mini":          (24000, 2000,  1.00),
    "Nissan":        (23000, 2000,  0.95),
    "Peugeot":       (20000, 1800,  0.96),
    "Renault":       (19000, 1600,  0.97),
    "Seat":          (22000, 2000,  0.95),
    "Skoda":         (23000, 2000,  0.93),
    "Subaru":        (28000, 2500,  0.93),
    "Suzuki":        (18000, 1500,  0.91),
    "Tesla":         (45000, 4000,  0.85),
    "Toyota":        (26000, 2200,  0.88),
    "Vauxhall":      (20000, 1800,  0.97),
    "Volkswagen":    (26000, 2200,  0.96),
    "Volvo":         (35000, 3000,  0.98),
}

FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"]
FUEL_WEIGHTS = [0.40, 0.30, 0.20, 0.10]  # realistic UK distribution
FUEL_PREMIUM = {"Petrol": 0, "Diesel": -200, "Hybrid": 2500, "Electric": 5000}

TRANSMISSION_TYPES = ["Manual", "Automatic"]
TRANS_WEIGHTS = [0.55, 0.45]
TRANS_PREMIUM = {"Manual": 0, "Automatic": 1500}

BODY_TYPES = ["Hatchback", "Saloon", "Estate", "SUV", "Coupe", "Convertible", "MPV"]
BODY_WEIGHTS = [0.30, 0.20, 0.12, 0.22, 0.06, 0.04, 0.06]

ENGINE_SIZES = [1.0, 1.2, 1.4, 1.5, 1.6, 1.8, 2.0, 2.5, 3.0]

N_SAMPLES = 15000


def depreciation_factor(age: float, dep_mod: float) -> float:
    """Non-linear depreciation: steep early, flattens later."""
    # Year 1: ~20%, Year 2: ~15%, Year 3: ~12%, then ~8% per year
    factor = 1.0
    rates = [0.20, 0.15, 0.12, 0.10, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04,
             0.04, 0.03, 0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01]
    for y in range(min(int(age), len(rates))):
        factor *= (1 - rates[y] * dep_mod)
    # fractional year
    frac = age - int(age)
    if int(age) < len(rates):
        factor *= (1 - rates[int(age)] * dep_mod * frac)
    return max(factor, 0.05)


def mileage_penalty(mileage: int, age: int) -> float:
    """Penalty for high mileage, adjusted for age expectations."""
    expected = age * 8500  # UK average ~8,500 mi/year
    excess = mileage - expected
    if excess <= 0:
        # Bonus for low mileage, but diminishing
        return max(excess * 0.015, -2500)
    else:
        # Penalty for high mileage, increasing
        return -excess * 0.025


def generate():
    rows = []
    for _ in range(N_SAMPLES):
        make = np.random.choice(list(MAKES.keys()))
        base_price, price_std, dep_mod = MAKES[make]

        # Randomise the new price for this specific car (trim level variance)
        new_price = max(8000, np.random.normal(base_price, price_std))

        # Age: weighted toward newer cars (more listings for recent years)
        age = int(np.random.exponential(scale=4.5))
        age = min(max(age, 0), 20)
        year = 2026 - age

        # Mileage: correlated with age + noise
        avg_annual = np.random.normal(8500, 1800)
        avg_annual = max(2000, avg_annual)
        mileage = int(avg_annual * max(age, 0.5) + np.random.normal(0, 1500))
        mileage = max(100, min(mileage, 250000))

        fuel = np.random.choice(FUEL_TYPES, p=FUEL_WEIGHTS)
        transmission = np.random.choice(TRANSMISSION_TYPES, p=TRANS_WEIGHTS)
        body_type = np.random.choice(BODY_TYPES, p=BODY_WEIGHTS)

        engine_size = np.random.choice(ENGINE_SIZES)
        if fuel == "Electric":
            engine_size = 0.0  # EVs don't have engine displacement

        previous_owners = np.random.choice([1, 2, 3, 4, 5],
                                           p=[0.30, 0.35, 0.20, 0.10, 0.05])
        service_history = np.random.choice([True, False], p=[0.55, 0.45])
        mot_months = np.random.choice(range(0, 13),
                                       p=[0.05, 0.05, 0.05, 0.05, 0.05,
                                          0.05, 0.08, 0.08, 0.08, 0.08,
                                          0.10, 0.13, 0.15])

        # ── Calculate price ────────────────────────────────────
        dep = depreciation_factor(age, dep_mod)
        price = new_price * dep

        # Mileage effect
        price += mileage_penalty(mileage, age)

        # Fuel premium
        price += FUEL_PREMIUM[fuel]

        # Transmission premium
        price += TRANS_PREMIUM[transmission]

        # Service history premium (scales with value)
        if service_history:
            price += min(price * 0.06, 1500)

        # MOT months effect
        price += (mot_months - 6) * 80  # ±£480 swing

        # Owner count penalty
        if previous_owners >= 3:
            price -= (previous_owners - 2) * 400
        if previous_owners == 1:
            price += 300

        # Body type adjustments
        if body_type == "SUV":
            price *= 1.08
        elif body_type == "Convertible":
            price *= 1.05
        elif body_type == "MPV":
            price *= 0.95

        # Engine size effect
        if engine_size >= 2.5:
            price *= 1.06
        elif engine_size <= 1.2 and engine_size > 0:
            price *= 0.95

        # Market noise (±6%)
        noise = np.random.normal(1.0, 0.03)
        price *= noise

        price = max(500, round(price / 50) * 50)  # Round to nearest £50

        rows.append({
            "make": make,
            "year": year,
            "mileage": mileage,
            "fuel_type": fuel,
            "transmission": transmission,
            "body_type": body_type,
            "engine_size": engine_size,
            "previous_owners": previous_owners,
            "service_history": int(service_history),
            "mot_months": mot_months,
            "price": price,
        })

    df = pd.DataFrame(rows)

    # ── Outlier injection (realistic: ~3% bad data) ──
    n_outliers = int(len(df) * 0.03)
    outlier_idx = np.random.choice(df.index, size=n_outliers, replace=False)
    for idx in outlier_idx:
        if np.random.random() < 0.5:
            df.loc[idx, "price"] *= np.random.uniform(0.15, 0.35)  # suspiciously cheap
        else:
            df.loc[idx, "price"] *= np.random.uniform(2.5, 4.0)   # absurdly overpriced

    df["price"] = df["price"].round(0).astype(int)
    df["price"] = df["price"].clip(lower=200)

    output_path = os.path.join(os.path.dirname(__file__), "uk_used_cars.csv")
    df.to_csv(output_path, index=False)
    print(f"Generated {len(df)} rows → {output_path}")
    print(f"Price stats: mean=£{df['price'].mean():,.0f}, "
          f"median=£{df['price'].median():,.0f}, "
          f"min=£{df['price'].min():,}, max=£{df['price'].max():,}")
    print(f"Makes: {df['make'].nunique()}")
    print(df.describe())


if __name__ == "__main__":
    generate()
