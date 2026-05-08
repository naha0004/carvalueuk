// explore.js - what-if price explorer with sliders

(function () {
  const data = getCarData();
  if (!data || !data.result) return;

  const car = data, baseEst = data.result.estimated_value;
  let wYear = parseInt(car.year), wMileage = car.mileage, wFuel = car.fuel_type;

  // guesses a new price based on the slider changes
  function estimate(y, m, f) {
    // Simple delta model from the base prediction
    let val = baseEst;
    const yearDiff = y - parseInt(car.year);
    val *= Math.pow(0.88, -yearDiff); // newer = more, older = less
    const mileDiff = m - car.mileage;
    val -= mileDiff * 0.08;
    // Fuel adjustments
    const fuelMult = { Petrol: 1.0, Diesel: 0.95, Hybrid: 1.08, Electric: 1.15 };
    const baseFuel = fuelMult[car.fuel_type] || 1.0;
    const newFuel = fuelMult[f] || 1.0;
    val *= newFuel / baseFuel;
    return Math.max(Math.round(val / 100) * 100, 1500);
  }

  // draws the sliders and shows the new price
  function render() {
    const newEst = estimate(wYear, wMileage, wFuel);
    const diff = newEst - baseEst;
    const diffColor = diff > 0 ? "#16A34A" : diff < 0 ? "#DC2626" : "#64748B";

    document.getElementById("explore-content").innerHTML = `
      <p class="text-sm text-muted mb-20" style="text-align:center">${car.make} ${car.model} — Base: £${fmt(baseEst)}</p>

      <div class="grid-2">
        <!-- Controls -->
        <div class="card">
          <div class="card-title">Adjust Parameters</div>

          <div class="form-group">
            <label class="form-label">Year: <strong id="exp-year-val">${wYear}</strong></label>
            <input type="range" min="2000" max="2026" value="${wYear}" style="width:100%;accent-color:#2563EB" oninput="window._expYear(this.value)">
          </div>

          <div class="form-group">
            <label class="form-label">Mileage: <strong id="exp-mile-val">${fmt(wMileage)}</strong></label>
            <input type="range" min="0" max="200000" step="1000" value="${wMileage}" style="width:100%;accent-color:#2563EB" oninput="window._expMile(this.value)">
          </div>

          <div class="form-group">
            <label class="form-label">Fuel Type</label>
            <select class="form-select" id="exp-fuel" onchange="window._expFuel(this.value)">
              <option ${wFuel==='Petrol'?'selected':''}>Petrol</option>
              <option ${wFuel==='Diesel'?'selected':''}>Diesel</option>
              <option ${wFuel==='Hybrid'?'selected':''}>Hybrid</option>
              <option ${wFuel==='Electric'?'selected':''}>Electric</option>
            </select>
          </div>

          <button class="btn btn-secondary" style="width:100%;justify-content:center" onclick="window._expReset()">Reset to Original</button>
        </div>

        <!-- Result -->
        <div>
          <div class="result-header" style="margin-bottom:16px">
            <p style="font-size:13px;color:#94A3B8">What-If Estimated Value</p>
            <p class="result-price">£${fmt(newEst)}</p>
            <p style="font-size:16px;margin-top:8px;color:${diffColor};font-weight:700">
              ${diff > 0 ? "+" : ""}£${fmt(diff)} vs. base
            </p>
          </div>

          <div class="card">
            <div class="card-title">Changes from Base</div>
            <table class="table">
              <tr><td class="fw-600">Year</td><td>${car.year} → ${wYear} (${wYear - parseInt(car.year) > 0 ? "+" : ""}${wYear - parseInt(car.year)} yrs)</td></tr>
              <tr><td class="fw-600">Mileage</td><td>${fmt(car.mileage)} → ${fmt(wMileage)} (${wMileage - car.mileage > 0 ? "+" : ""}${fmt(wMileage - car.mileage)} mi)</td></tr>
              <tr><td class="fw-600">Fuel</td><td>${car.fuel_type} → ${wFuel}</td></tr>
            </table>
          </div>
        </div>
      </div>`;
  }

  window._expYear = v => { wYear = parseInt(v); render(); };
  window._expMile = v => { wMileage = parseInt(v); render(); };
  window._expFuel = v => { wFuel = v; render(); };
  window._expReset = () => { wYear = parseInt(car.year); wMileage = car.mileage; wFuel = car.fuel_type; render(); };

  render();
})();
