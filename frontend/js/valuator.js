// valuator.js - handles the form, reg lookup, and showing results

// Populate year dropdown and bind event listeners
(function() {
  const sel = document.getElementById("year");
  for (let y = 2026; y >= 2000; y--) {
    const opt = document.createElement("option");
    opt.value = y; opt.textContent = y;
    sel.appendChild(opt);
  }

  // Bind events via addEventListener (not inline HTML handlers)
  document.getElementById("vrn-btn").addEventListener("click", doVrnLookup);
  document.getElementById("val-form").addEventListener("submit", submitValuation);
})();


// looks up a car by reg using the MOT API
async function doVrnLookup() {
  const vrn = document.getElementById("vrn").value.trim();
  const status = document.getElementById("vrn-status");
  if (!vrn) { status.textContent = "Enter a registration."; return; }

  status.textContent = "Looking up...";
  status.style.color = "#64748B";
  try {
    const data = await lookupMOT(vrn);
    if (!data) { status.textContent = "No data returned."; status.style.color = "#D97706"; return; }

    // The DVSA MOT API returns different structures — handle both
    const vehicle = data.vehicle || data;
    const motTests = data.motTests || data.mot_tests || vehicle.motTests || [];

    // get the make
    const rawMake = (vehicle.make || data.make || "").toString();
    const make = rawMake.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    // Map common DVSA names to our dropdown values
    const makeMap = { "Mercedes": "Mercedes-Benz", "Merc": "Mercedes-Benz", "Land": "Land Rover", "Mg": "MG", "Seat": "SEAT", "Bmw": "BMW" };
    const mappedMake = makeMap[make] || make;
    const makeSel = document.getElementById("make");
    for (const o of makeSel.options) {
      if (o.value.toLowerCase() === mappedMake.toLowerCase()) { makeSel.value = o.value; break; }
    }

    // get the model
    const rawModel = (vehicle.model || data.model || "").toString();
    const model = rawModel.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    if (model) document.getElementById("model").value = model;

    // get the year
    let year = vehicle.manufactureYear || data.manufactureYear || data.manufacture_year || "";
    if (!year) {
      // Try to extract from firstUsedDate or manufactureDate (format: "2009.02.20" or "2009-02-20")
      const dateStr = vehicle.firstUsedDate || data.firstUsedDate || vehicle.manufactureDate || data.manufactureDate || "";
      if (dateStr) year = parseInt(dateStr.substring(0, 4));
    }
    if (!year && vehicle.registrationDate) {
      year = parseInt(vehicle.registrationDate.substring(0, 4));
    }
    if (year) document.getElementById("year").value = year;

    // get fuel type
    const fuel = (vehicle.fuelType || data.fuelType || data.fuel_type || "").toString().toUpperCase();
    if (fuel) {
      const fuelMap = { "PETROL": "Petrol", "DIESEL": "Diesel", "ELECTRIC": "Electric", "ELECTRICITY": "Electric", "HYBRID ELECTRIC (CLEAN)": "Hybrid", "HYBRID": "Hybrid" };
      const mapped = fuelMap[fuel] || (fuel.includes("HYBRID") ? "Hybrid" : fuel.includes("ELEC") ? "Electric" : "");
      if (mapped) document.getElementById("fuel_type").value = mapped;
    }

    // get mileage from the last MOT test
    let lastMileage = null;
    let motExpiry = null;
    if (motTests.length > 0) {
      // Sort by date descending to get most recent
      const sorted = [...motTests].sort((a, b) => {
        const da = a.completedDate || a.completed_date || "";
        const db = b.completedDate || b.completed_date || "";
        return db.localeCompare(da);
      });
      // Get mileage from most recent test that has one
      for (const test of sorted) {
        const odo = test.odometerValue || test.odometer_value;
        if (odo && parseInt(odo) > 0) { lastMileage = parseInt(odo); break; }
      }
      // Get MOT expiry from most recent test
      for (const test of sorted) {
        const exp = test.expiryDate || test.expiry_date;
        if (exp) { motExpiry = exp; break; }
      }
    }

    if (lastMileage) document.getElementById("mileage").value = lastMileage;

    // Save MOT history for analysis (or clear if none)
    if (motTests.length > 0) {
      setMotHistory(motTests);
    } else {
      localStorage.removeItem("motHistory");
    }

    // work out how many months of MOT are left
    if (motExpiry) {
      // Parse date (format: "2024.11.15" or "2024-11-15")
      const parts = motExpiry.replace(/\./g, "-").split("-");
      const expiryDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      const now = new Date();
      const diffMs = expiryDate - now;
      const diffMonths = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30.44));
      const motMonths = Math.max(0, Math.min(12, diffMonths));
      document.getElementById("mot_months").value = motMonths;
    }

    // get engine size if the API gave it
    const engineSize = vehicle.engineSize || data.engineSize || data.engine_size;
    if (engineSize) {
      // DVSA returns in cc (e.g. 1339), convert to litres
      const litres = parseInt(engineSize) > 100 ? (parseInt(engineSize) / 1000).toFixed(1) : engineSize;
      document.getElementById("engine_size").value = litres;
    }

    // show the user what we found
    const motStatus = motExpiry ? (new Date(motExpiry.replace(/\./g, "-")) > new Date() ? "MOT valid" : "MOT EXPIRED") : "No MOT data";
    const mileStr = lastMileage ? `, ${lastMileage.toLocaleString()} mi` : "";
    status.innerHTML = `Found: ${mappedMake} ${model} (${year || "?"}${mileStr})<br><span style="font-size:10px;color:${motStatus.includes("EXPIRED") ? "#DC2626" : "#16A34A"}">${motStatus}${motExpiry ? " — expires " + motExpiry.replace(/\./g, "/") : ""}</span><br><span style="font-size:10px;color:#888">⚠ Check fields below — the MOT API doesn't provide transmission, body type, or exact current mileage. Update these from the listing.</span>`;
    status.style.color = "#16A34A";

  } catch (e) {
    status.textContent = e.message || "Lookup failed.";
    status.style.color = "#DC2626";
  }
}


// when the user clicks submit, send the form to the backend
async function submitValuation(e) {
  e.preventDefault();
  const btn = document.getElementById("submit-btn");
  btn.textContent = "Calculating..."; btn.disabled = true;

  const formData = {
    make: document.getElementById("make").value,
    model: document.getElementById("model").value,
    year: parseInt(document.getElementById("year").value),
    mileage: parseInt(document.getElementById("mileage").value),
    fuel_type: document.getElementById("fuel_type").value,
    transmission: document.getElementById("transmission").value,
    body_type: document.getElementById("body_type").value,
    engine_size: parseFloat(document.getElementById("engine_size").value),
    previous_owners: parseInt(document.getElementById("previous_owners").value) || 2,
    service_history: document.getElementById("service_history").checked,
    mot_months: parseInt(document.getElementById("mot_months").value),
  };

  const askingPrice = parseInt(document.getElementById("asking_price").value) || null;

  try {
    const result = await predictPrice(formData);
    // Save to localStorage for other pages
    setCarData({ ...formData, asking_price: askingPrice, result });
    renderResults(formData, askingPrice, result);
  } catch (err) {
    document.getElementById("results-panel").innerHTML = `
      <div class="alert alert-red">
        <strong>Error:</strong> ${err.message || String(err)}
      </div>`;
  } finally {
    btn.textContent = "Get Valuation"; btn.disabled = false;
  }
}


// shows the results on the page (price, MOT, tips etc)
function renderResults(car, askingPrice, result) {
  const est = result.estimated_value;
  const lo = result.low_range;
  const hi = result.high_range;
  const age = 2026 - car.year;

  // Deal score
  let dealScore = 50, dealLabel = "Fair Price", dealColor = "#D97706", dealBg = "#FEF3C7";
  if (askingPrice) {
    const ratio = askingPrice / est;
    if (ratio < 0.85) { dealScore = 90; dealLabel = "Great Deal"; dealColor = "#16A34A"; dealBg = "#DCFCE7"; }
    else if (ratio < 0.95) { dealScore = 75; dealLabel = "Good Deal"; dealColor = "#16A34A"; dealBg = "#DCFCE7"; }
    else if (ratio <= 1.05) { dealScore = 55; dealLabel = "Fair Price"; dealColor = "#D97706"; dealBg = "#FEF3C7"; }
    else if (ratio <= 1.15) { dealScore = 30; dealLabel = "Slightly Over"; dealColor = "#EA580C"; dealBg = "#FED7AA"; }
    else { dealScore = 15; dealLabel = "Overpriced"; dealColor = "#DC2626"; dealBg = "#FEE2E2"; }
  }

  // Red flags
  const flags = getRedFlags(car, askingPrice, est);

  // Feature importances
  const featHtml = result.feature_importances
    ? result.feature_importances.map(f => `
        <div class="flex-between mb-8">
          <span class="text-sm">${f.label}</span>
          <span class="text-sm fw-600">${f.percentage}%</span>
        </div>
        <div class="progress-track mb-12">
          <div class="progress-fill" style="width:${f.percentage * 2}%;background:${f.percentage > 15 ? '#2563EB' : '#94A3B8'}"></div>
        </div>`).join("")
    : "<p class='text-muted text-sm'>Feature data unavailable.</p>";

  // Negotiation tips
  const tips = [];
  if (askingPrice && askingPrice > est) tips.push(`Asking price is £${fmt(askingPrice - est)} above estimate — use this as leverage.`);
  if (car.mileage > 60000) tips.push("Higher mileage gives you negotiation room on price.");
  if (car.mot_months < 3) tips.push("Short MOT — ask seller to renew or reduce price.");
  if (!car.service_history) tips.push("No service history — justify a discount.");
  if (age > 5) tips.push("Car is over 5 years old — depreciation supports a lower offer.");
  if (tips.length === 0) tips.push("This car looks fairly priced based on the data.");

  const html = `
    <!-- Price Header -->
    <div class="result-header">
      <div class="flex-between mb-8">
        <div>
          <p style="font-size:13px;color:#94A3B8">${car.make} ${car.model} (${car.year})</p>
          <p class="result-price">£${fmt(est)}</p>
          <p class="result-range">Range: £${fmt(lo)} – £${fmt(hi)}</p>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm" style="background:#16A34A;border:1px solid #15803D;color:white;padding:6px 16px;font-weight:600;cursor:pointer" onclick="doSave()">Save to Compare</button>
        </div>
      </div>
      ${askingPrice ? `
        <div class="flex-between" style="margin-top:12px">
          <span style="font-size:13px;color:#94A3B8">Asking: £${fmt(askingPrice)}</span>
          <span class="deal-badge" style="background:${dealBg};color:${dealColor}">${dealLabel} (${dealScore}/100)</span>
        </div>` : ""}
    </div>

    <!-- Red Flags -->
    ${flags.length > 0 ? `
      <div class="alert alert-red mb-20">
        <b>Warning Signs</b>
        <ul style="padding-left:20px;margin-top:6px;font-size:13px">
          ${flags.map(f => `<li style="margin-bottom:3px">${f}</li>`).join("")}
        </ul>
      </div>` : ""}
    <!-- 3-column card layout -->
    <div class="grid-3 mb-20" style="align-items:start">

      <!-- Card 1: MOT History -->
      ${(() => {
        const motData = getMotHistory();
        const mot = analyseMotHistory(motData);
        if (!mot) return '<div class="card"><div class="card-title">MOT History</div><p class="text-sm text-muted">Look up a registration to see MOT history analysis.</p></div>';
        return `
      <div class="card">
        <div class="card-title">MOT History</div>
        <div class="flex-between mb-8">
          <span style="font-size:11px;font-weight:600;color:#334155">Reliability</span>
          <span style="font-size:20px;font-weight:700;color:${mot.scoreColor}">${mot.score}/10</span>
        </div>
        <div class="progress-track mb-4"><div class="progress-fill" style="width:${mot.score * 10}%;background:${mot.scoreColor}"></div></div>
        <p class="text-xs mb-12" style="color:${mot.scoreColor}">${mot.scoreLabel} — ${mot.total} tests, ${mot.passRate}% pass rate</p>

        ${mot.mileageFlag ? `<div class="alert alert-red mb-8" style="font-size:11px;padding:8px"><strong>Clocking:</strong> ${mot.mileageFlag}</div>` : ''}

        ${mot.recurring.length > 0 ? `
        <p style="font-size:11px;font-weight:600;margin-bottom:4px">Recurring Issues</p>
        ${mot.recurring.slice(0, 4).map(r => `<div class="flex-between" style="font-size:11px;padding:3px 0;border-bottom:1px solid #f1f1f1"><span style="text-transform:capitalize">${r.issue.substring(0, 40)}${r.issue.length > 40 ? '...' : ''}</span><span class="fw-600" style="color:#DC2626">${r.count}x</span></div>`).join('')}
        ` : '<p class="text-xs text-muted">No recurring issues found.</p>'}

        <p style="font-size:11px;font-weight:600;margin:10px 0 4px">Timeline</p>
        ${mot.timeline.map(t => `<div class="flex-between" style="font-size:10px;padding:2px 0;border-bottom:1px solid #f8f8f8"><span>${t.date.substring(0, 10)}</span><span style="color:${t.result === 'PASSED' ? '#16A34A' : '#DC2626'};font-weight:600">${t.result}</span><span>${t.miles > 0 ? fmt(t.miles) + ' mi' : '—'}</span></div>`).join('')}
        <p class="text-xs mt-8">Source: DVSA MOT History API</p>
      </div>`;
      })()}

      <!-- Card 2: What Influenced This Price -->
      <div class="card">
        <div class="card-title">What Influenced This Price</div>
        ${featHtml}
        <p class="text-xs mt-8">* Based on analysis of UK market listings.</p>
      </div>

      <!-- Card 3: Vehicle + Tips -->
      <div class="card">
        <div class="card-title">Vehicle Summary</div>
        <table class="table mb-12">
          <tr><td class="fw-600">Make/Model</td><td>${car.make} ${car.model}</td></tr>
          <tr><td class="fw-600">Year</td><td>${car.year}</td></tr>
          <tr><td class="fw-600">Mileage</td><td>${fmt(car.mileage)} miles</td></tr>
          <tr><td class="fw-600">Fuel</td><td>${car.fuel_type}</td></tr>
          <tr><td class="fw-600">Transmission</td><td>${car.transmission}</td></tr>
          <tr><td class="fw-600">Body Type</td><td>${car.body_type}</td></tr>
        </table>
        <p style="font-size:12px;font-weight:600;margin-bottom:6px">Negotiation Tips</p>
        <ul style="padding-left:16px;font-size:12px;color:#334155;line-height:1.6">
          ${tips.map(t => `<li style="margin-bottom:4px">${t}</li>`).join("")}
        </ul>
      </div>

    </div>

    <!-- Disclaimer -->
    <div class="alert alert-gray">
      <b>Note:</b> Estimates based on UK market data. Running costs are rough estimates. Always inspect vehicles in person.
    </div>`;

  document.getElementById("results-panel").innerHTML = html;
}


// saves this car so the user can compare it later
function doSave() {
  const data = getCarData();
  if (!data || !data.result) return;
  saveCar({
    make: data.make, model: data.model, year: data.year,
    mileage: data.mileage, fuel_type: data.fuel_type,
    body_type: data.body_type, transmission: data.transmission,
    estimated_value: data.result.estimated_value,
    asking_price: data.asking_price,
  });
  alert("Car saved to Compare page.");
}

