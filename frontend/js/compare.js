// compare.js - side by side car comparison

(function () {
  // shows the table with all saved cars side by side
  function render() {
    const saved = getSavedCars();
    const el = document.getElementById("compare-content");

    if (saved.length === 0) {
      el.innerHTML = `
        <div class="card" style="text-align:center;padding:60px 24px">
          <h3 style="font-size:22px;font-weight:700;margin-bottom:8px">No saved cars yet</h3>
          <p class="text-sm text-muted mb-16">Go to the Valuator, get a valuation, and click <b>Save</b> to add cars here.</p>
          <a href="/" class="btn btn-primary">Go to Valuator</a>
        </div>`;
      return;
    }

    // Build comparison table
    const rows = [
      { label: "Make", key: "make" },
      { label: "Model", key: "model" },
      { label: "Year", key: "year" },
      { label: "Mileage", key: "mileage", fmt: v => fmt(v) + " mi" },
      { label: "Fuel", key: "fuel_type" },
      { label: "Body Type", key: "body_type" },
      { label: "Transmission", key: "transmission" },
      { label: "Estimated Value", key: "estimated_value", fmt: v => "£" + fmt(v) },
      { label: "Asking Price", key: "asking_price", fmt: v => v ? "£" + fmt(v) : "—" },
    ];

    // Computed rows
    const computedRows = saved.map(c => {
      const age = 2026 - parseInt(c.year);
      const body = c.body_type || "Hatchback";
      const group = calculateInsuranceGroup(c.make, c.estimated_value, body, c.fuel_type || "Petrol", age);
      const dep = getDepreciationRate(c.make, c.fuel_type || "Petrol", body, age, c.mileage);
      const mpg = getAvgMpg(c.fuel_type || "Petrol", body);
      return { group, dep: Math.round(dep * 100), mpg };
    });

    // score each car out of 100
    // 5 factors, each worth 0-20 points
    const scores = saved.map((c, i) => {
      const cr = computedRows[i];
      // 1. Value (20pts) — cheaper = better. £0=20, £50k+=0
      const valuePts = Math.round(Math.max(0, 20 - (c.estimated_value / 2500)));
      // 2. Insurance (20pts) — lower group = better. Group 1=20, Group 50=0
      const insPts = Math.round(Math.max(0, 20 - (cr.group * 0.4)));
      // 3. Depreciation (20pts) — slower = better. 0%=20, 20%+=0
      const depPts = Math.round(Math.max(0, 20 - cr.dep));
      // 4. Fuel Economy (20pts) — higher MPG = better. 60+=20, 20=0
      const fuelPts = Math.round(Math.min(20, Math.max(0, (cr.mpg - 20) * 0.5)));
      // 5. Mileage (20pts) — lower = better. 0mi=20, 200k+=0
      const milePts = Math.round(Math.max(0, 20 - (c.mileage / 10000)));

      const total = Math.min(100, valuePts + insPts + depPts + fuelPts + milePts);
      return { total, valuePts, insPts, depPts, fuelPts, milePts };
    });

    // Find winner (highest score)
    const maxScore = Math.max(...scores.map(s => s.total));
    const winnerIdx = scores.findIndex(s => s.total === maxScore);
    const winner = saved[winnerIdx];
    const winnerComp = computedRows[winnerIdx];

    // Build advantages list
    const advantages = [];
    if (saved.length >= 2) {
      const otherIdxs = saved.map((_, i) => i).filter(i => i !== winnerIdx);
      otherIdxs.forEach(oi => {
        if (computedRows[winnerIdx].group < computedRows[oi].group) advantages.push("Lower insurance group");
        if (computedRows[winnerIdx].dep < computedRows[oi].dep) advantages.push("Slower depreciation — holds value better");
        if (computedRows[winnerIdx].mpg > computedRows[oi].mpg) advantages.push("Better fuel economy");
        if (winner.mileage < saved[oi].mileage) advantages.push("Lower mileage");
        if (winner.estimated_value < saved[oi].estimated_value) advantages.push("Lower purchase price");
        if (winner.estimated_value > saved[oi].estimated_value) advantages.push("Higher residual value");
      });
    }
    const uniqueAdvantages = [...new Set(advantages)];

    el.innerHTML = `
      <div class="card mb-20">
        <table class="table">
          <thead>
            <tr>
              <th></th>
              ${saved.map((c, i) => `<th style="${i === winnerIdx ? 'color:#16A34A;font-weight:700' : ''}">${c.make} ${c.model} ${i === winnerIdx ? '(Best)' : ''} <button onclick="window._removeCar(${i})" style="background:none;border:none;color:#DC2626;cursor:pointer;font-size:11px;margin-left:4px">✕</button></th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `<tr>
              <td class="fw-600">${r.label}</td>
              ${saved.map(c => `<td>${r.fmt ? r.fmt(c[r.key]) : (c[r.key] || "—")}</td>`).join("")}
            </tr>`).join("")}
            <tr><td class="fw-600">Insurance Group</td>${computedRows.map(c => `<td>${c.group}/50</td>`).join("")}</tr>
            <tr><td class="fw-600">Depreciation Rate</td>${computedRows.map(c => `<td>${c.dep}%/yr</td>`).join("")}</tr>
            <tr><td class="fw-600">Est. MPG</td>${computedRows.map(c => `<td>${c.mpg}</td>`).join("")}</tr>
            <tr style="border-top:2px solid #0F172A"><td class="fw-700">Overall Score</td>${scores.map((s, i) => `<td class="fw-700" style="color:${i === winnerIdx ? '#16A34A' : '#0F172A'};font-size:16px">${s.total}/100 ${i === winnerIdx ? '(Best)' : ''}</td>`).join("")}</tr>
          </tbody>
        </table>
      </div>

      <!-- Verdict -->
      ${saved.length >= 2 ? `
      <div class="card mb-20" style="border-left:4px solid #16A34A">
        <div class="card-title" style="font-size:18px;margin-bottom:12px">Verdict: ${winner.make} ${winner.model}</div>
        <p class="text-sm" style="margin-bottom:12px;line-height:1.6">
          Based on 5 equally weighted factors, the <strong>${winner.make} ${winner.model} (${winner.year})</strong> scores <strong>${scores[winnerIdx].total}/100</strong> — the highest overall.
        </p>
        <p class="text-sm fw-600" style="margin-bottom:6px">Score breakdown (each out of 20):</p>
        <table class="table" style="margin-bottom:12px">
          <thead><tr><th>Factor</th><th>What it measures</th>${saved.map((c,i) => `<th style="${i===winnerIdx?'color:#16A34A':''}">${c.make}</th>`).join('')}</tr></thead>
          <tbody>
            <tr><td class="fw-600">Value</td><td class="text-muted">Lower price = higher score</td>${scores.map(s => `<td>${s.valuePts}/20</td>`).join('')}</tr>
            <tr><td class="fw-600">Insurance</td><td class="text-muted">Lower group = higher score</td>${scores.map(s => `<td>${s.insPts}/20</td>`).join('')}</tr>
            <tr><td class="fw-600">Depreciation</td><td class="text-muted">Holds value = higher score</td>${scores.map(s => `<td>${s.depPts}/20</td>`).join('')}</tr>
            <tr><td class="fw-600">Fuel Economy</td><td class="text-muted">Higher MPG = higher score</td>${scores.map(s => `<td>${s.fuelPts}/20</td>`).join('')}</tr>
            <tr><td class="fw-600">Mileage</td><td class="text-muted">Lower miles = higher score</td>${scores.map(s => `<td>${s.milePts}/20</td>`).join('')}</tr>
            <tr style="border-top:2px solid #0F172A"><td class="fw-700">Total</td><td></td>${scores.map((s,i) => `<td class="fw-700" style="color:${i===winnerIdx?'#16A34A':'#0F172A'}">${s.total}/100</td>`).join('')}</tr>
          </tbody>
        </table>
        ${uniqueAdvantages.length > 0 ? `
          <p class="text-sm fw-600" style="margin-bottom:6px">Key advantages:</p>
          <ul style="padding-left:20px;font-size:13px;color:#334155;line-height:1.8">
            ${uniqueAdvantages.map(a => `<li>${a}</li>`).join("")}
          </ul>` : ""}
      </div>` : ""}

      <button class="btn btn-secondary" onclick="window._clearAll()">Clear All</button>`;
  }

  window._removeCar = i => { removeSavedCar(i); render(); };
  window._clearAll = () => { clearSavedCars(); render(); };

  render();
})();
