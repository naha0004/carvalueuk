// costs.js - annual running costs breakdown

(function () {
  const data = getCarData();
  if (!data || !data.result) return;

  const car = data, est = data.result.estimated_value;
  const age = 2026 - parseInt(car.year);
  const body = car.body_type || "Hatchback";
  const group = calculateInsuranceGroup(car.make, est, body, car.fuel_type, age);
  const mpg = getAvgMpg(car.fuel_type, body);
  const dep = getDepreciationRate(car.make, car.fuel_type, body, age, car.mileage);

  // Annual costs
  const insBase = Math.round(600 * (1 + (group - 25) * 0.03));
  const isEv = car.fuel_type === "Electric";
  const fuelPrices = { Petrol: 1.42, Diesel: 1.48, Hybrid: 1.42, Electric: 0.30 };
  const ppl = fuelPrices[car.fuel_type] || 1.42;
  const annualMiles = 8000;
  let fuelCost;
  if (isEv) fuelCost = Math.round((annualMiles / 3.5) * ppl);
  else fuelCost = Math.round((annualMiles / mpg) * 4.546 * ppl);
  let ved = 180; if (isEv) ved = 0; else if (age < 2) ved = 600;
  const prem = est > 25000 && age < 6 && ['BMW','Mercedes-Benz','Audi','Jaguar','Land Rover','Porsche','Tesla','Lexus','Volvo'].includes(car.make) ? 410 : 0;
  const maint = age > 10 ? 1200 : age > 5 ? 800 : 500;
  const depCost = Math.round(est * dep);
  const total = insBase + fuelCost + ved + prem + maint + depCost;

  const costs = [
    { label: "Insurance (est.)", value: insBase, color: "#2563EB" },
    { label: "Fuel (" + annualMiles.toLocaleString() + " mi/yr)", value: fuelCost, color: "#F59E0B" },
    { label: "Road Tax (VED)", value: ved + prem, color: "#10B981" },
    { label: "Maintenance & Servicing", value: maint, color: "#8B5CF6" },
    { label: "Depreciation (year 1)", value: depCost, color: "#EF4444" },
  ];

  // Keep vs upgrade
  const keepYrs = [1, 2, 3, 5];
  const keepRows = keepYrs.map(y => {
    const futV = Math.round(est * Math.pow(1 - dep, y));
    const totalCost = Math.round((est - futV) + (fuelCost + insBase + ved + maint) * y);
    const costPerYr = Math.round(totalCost / y);
    return { y, futV, totalCost, costPerYr };
  });

  document.getElementById("costs-content").innerHTML = `
    <p class="text-sm text-muted mb-20" style="text-align:center">${car.make} ${car.model} (${car.year}) — Est. £${fmt(est)}</p>

    <!-- Annual Cost Breakdown -->
    <div class="card mb-20">
      <div class="card-title">Estimated Annual Running Cost</div>
      <div class="flex-between mb-16">
        <span style="font-size:14px;color:#64748B">Total per year</span>
        <span style="font-size:28px;font-weight:800;color:#0F172A">£${fmt(total)}</span>
      </div>
      <div style="display:flex;height:24px;border-radius:6px;overflow:hidden;margin-bottom:16px">
        ${costs.map(c => `<div style="width:${(c.value/total*100)}%;background:${c.color}" title="${c.label}: £${fmt(c.value)}"></div>`).join("")}
      </div>
      ${costs.map(c => `
        <div class="flex-between mb-8">
          <div style="display:flex;align-items:center;gap:8px">
            <div style="width:10px;height:10px;border-radius:2px;background:${c.color}"></div>
            <span class="text-sm">${c.label}</span>
          </div>
          <span class="text-sm fw-700">£${fmt(c.value)}</span>
        </div>`).join("")}
      <p class="text-xs mt-12">Based on ${annualMiles.toLocaleString()} miles/year, ${car.fuel_type} at ${ppl}/L, experienced driver insurance profile.</p>
    </div>

    <!-- Keep vs Upgrade -->
    <div class="card mb-20">
      <div class="card-title">Keep vs. Upgrade — "Flip" Potential</div>
      <p class="text-xs text-muted mb-12">How much this car costs you per year if you keep it vs. upgrading sooner.</p>
      <table class="table">
        <thead><tr><th>Keep for</th><th>Future Value</th><th>Total Cost</th><th>Cost/Year</th></tr></thead>
        <tbody>
          ${keepRows.map(r => `<tr>
            <td class="fw-600">${r.y} yr${r.y > 1 ? "s" : ""}</td>
            <td>£${fmt(r.futV)}</td>
            <td>£${fmt(r.totalCost)}</td>
            <td class="fw-700" style="color:${r.costPerYr < total ? '#16A34A' : '#0F172A'}">£${fmt(r.costPerYr)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      <p class="text-xs mt-8">Depreciation rate: ${Math.round(dep * 100)}%/yr (${car.make}, ${car.fuel_type}, ${body}, ${fmt(car.mileage)} miles).</p>
    </div>

    <!-- Monthly Budget -->
    <div class="card">
      <div class="card-title">Monthly Budget Summary</div>
      <div class="grid-3" style="gap:8px">
        <div class="stat-box"><p class="stat-label">Monthly Total</p><p class="stat-value" style="font-size:20px">£${Math.round(total / 12)}</p></div>
        <div class="stat-box"><p class="stat-label">Daily Cost</p><p class="stat-value" style="font-size:20px">£${(total / 365).toFixed(2)}</p></div>
        <div class="stat-box"><p class="stat-label">Cost per Mile</p><p class="stat-value stat-value-blue" style="font-size:20px">${((total / annualMiles) * 100).toFixed(1)}p</p></div>
      </div>
    </div>`;
})();
