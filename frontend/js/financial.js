// financial.js - insurance, finance and commuter cost tools

(async function () {
  const data = getCarData();
  if (!data || !data.result) return; // no-car message already in HTML

  const car = data;
  const est = data.result.estimated_value;
  const age = 2026 - parseInt(car.year);
  const body = car.body_type || "Hatchback";
  const mpg = getAvgMpg(car.fuel_type, body);
  const volatility = VOLATILITY_ALERTS[car.make] || null;
  const liquidity = LIQUIDITY[car.make] || 5;

  // get insurance group from the ML model
  let group = 15; // default
  let mlInsurance = null;
  try {
    const resp = await fetch(`${API_BASE}/predict-insurance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        make: car.make,
        engine_size: parseFloat(car.engine_size) || 1.6,
        fuel_type: car.fuel_type || "Petrol",
        body_type: body,
        value: est,
        age: age,
        driver_age: 25,
      }),
    });
    if (resp.ok) {
      mlInsurance = await resp.json();
      group = mlInsurance.insurance_group;
    }
  } catch (e) {
    // Fallback to rule-based
    group = calculateInsuranceGroup(car.make, est, body, car.fuel_type, age);
  }


  // works out insurance cost for the driver's age group
  function insCalc(profile) {
    const driverAges = { new: 19, young: 25, experienced: 45 };
    const ranges = { new: "£1,200 – £2,500+", young: "£800 – £1,500", experienced: "£400 – £800" };

    // Call ML for this specific driver profile
    const base = 200 + (group * 25);
    const multipliers = { new: 2.4, young: 1.2, experienced: 0.85 };
    const annual = Math.round(base * (multipliers[profile] || 1));
    return { annual, monthly: Math.round(annual / 12), range: ranges[profile] };
  }


  // works out monthly payments for HP and PCP finance
  function finCalcFor(price, apr, term) {
    const p = price, mr = apr / 100 / 12, n = term;
    const hpM = mr > 0 ? p * mr * Math.pow(1 + mr, n) / (Math.pow(1 + mr, n) - 1) : p / n;
    const hpT = hpM * n, hpI = hpT - p;
    const pcpF = p * 0.6, balloon = p * 0.4;
    const pcpM = mr > 0 ? pcpF * mr * Math.pow(1 + mr, n) / (Math.pow(1 + mr, n) - 1) : pcpF / n;
    const pcpT = pcpM * n + balloon, pcpI = pcpT - p;
    const yrs = n / 12;
    const dep = getDepreciationRate(car.make, car.fuel_type, body, age, car.mileage);
    const futV = Math.round(p * Math.pow(1 - dep, yrs));
    const depL = p - futV;
    return {
      hp: { m: Math.round(hpM), t: Math.round(hpT), i: Math.round(hpI), a: Math.round((hpI + depL) / yrs) },
      pcp: { m: Math.round(pcpM), t: Math.round(pcpT), i: Math.round(pcpI), b: Math.round(balloon), a: Math.round((pcpI + depL) / yrs) },
      cash: { a: Math.round(depL / yrs) }, depL, futV, yrs, dep: Math.round(dep * 100), price: p,
    };
  }


  // works out how much the commute costs per week/month/year
  function commuterCalc(wkMiles) {
    const yrMiles = wkMiles * 52;
    const prices = { 'Petrol': 1.42, 'Diesel': 1.48, 'Hybrid': 1.42, 'Electric': 0.30 };
    const ppl = prices[car.fuel_type] || 1.42;
    const isEv = car.fuel_type === "Electric";
    let wk;
    if (isEv) { wk = (wkMiles / 3.5) * ppl; }
    else { wk = (wkMiles / mpg) * 4.546 * ppl; }
    let ved = 180;
    if (isEv) ved = 0; else if (age < 2) ved = 600;
    const prem40k = est > 25000 && age < 6 && ['BMW','Mercedes-Benz','Audi','Jaguar','Land Rover','Porsche','Tesla','Lexus','Volvo'].includes(car.make) ? 410 : 0;
    return { wk: Math.round(wk), mo: Math.round(wk * 4.33), yr: Math.round(wk * 52), ved, prem: prem40k, mpg, isEv };
  }


  let profile = "experienced", apr = 7.9, term = 48, wkMiles = 150;
  let listedPrice = car.asking_price || 0;

  // draws all the cards on the page
  function render() {
    const ins = insCalc(profile);
    const finEst = finCalcFor(est, apr, term);
    const hasListed = listedPrice > 0;
    const finList = hasListed ? finCalcFor(listedPrice, apr, term) : null;
    const priceDiff = hasListed ? listedPrice - est : 0;
    const priceDiffPct = hasListed ? Math.round((priceDiff / est) * 100) : 0;
    const com = commuterCalc(wkMiles);
    const dep = getDepreciationRate(car.make, car.fuel_type, body, age, car.mileage);
    const bandLabel = group <= 10 ? "Very Low" : group <= 20 ? "Low" : group <= 30 ? "Mid" : group <= 40 ? "High" : "Very High";

    // Resale
    const mAt100k = car.mileage < 100000 ? Math.ceil((100000 - car.mileage) / 8000) : 0;
    const vAt100k = mAt100k > 0 ? Math.round(est * Math.pow(1 - dep, mAt100k) * 0.85) : Math.round(est * 0.7);
    const yTo10 = Math.max(0, 10 - age);
    const vAt10 = yTo10 > 0 ? Math.round(est * Math.pow(1 - dep, yTo10)) : Math.round(est * 0.75);
    let bestTime = "condition matters more than timing at this age";
    if (car.fuel_type === 'Diesel' && age < 5) bestTime = "sell soon — diesel demand is declining year-on-year";
    else if (age < 3) bestTime = "before 5 years old (steepest depreciation is years 1-3)";
    else if (age < 7) bestTime = "before it hits 100,000 miles";
    const liqColor = liquidity >= 8 ? "#16A34A" : liquidity >= 5 ? "#D97706" : "#DC2626";
    const liqBar = liquidity >= 8 ? "#22C55E" : liquidity >= 5 ? "#F59E0B" : "#EF4444";

    document.getElementById("financial-content").innerHTML = `
      <p class="text-sm text-muted mb-20" style="text-align:center">${car.make} ${car.model} (${car.year}) — Est. £${fmt(est)}</p>
      <div class="grid-2" style="align-items:start">

        <!-- Insurance -->
        <div class="card">
          <div class="card-title">Insurance Estimator</div>
          <label class="form-label-sm">Your driver profile</label>
          <select class="form-select mb-12" id="fin-profile" onchange="window._finProfile(this.value)">
            <option value="new">New Driver (17-21)</option>
            <option value="young">Young Professional (22-29)</option>
            <option value="experienced" selected>Experienced Driver (30-60)</option>
          </select>
          <div class="grid-2" style="gap:8px">
            <div class="stat-box">
              <p class="stat-label">Estimated Annual</p>
              <p class="stat-value">£${fmt(ins.annual)}</p>
              <p class="stat-note">≈ £${ins.monthly}/month</p>
            </div>
            <div class="stat-box">
              <p class="stat-label">ABI Insurance Group</p>
              <p class="stat-value stat-value-blue">${group}<span style="font-size:12px;font-weight:400">/50</span></p>
              <p class="stat-note">${bandLabel} risk band</p>
            </div>
          </div>

          ${volatility ? `<div class="alert alert-red mt-8"><strong>Volatility Alert:</strong> ${volatility}</div>` : ""}

        </div>

        <!-- Finance -->
        <div class="card">
          <div class="card-title">Finance or Buy Outright?</div>
          <div class="grid-3" style="gap:8px;margin-bottom:10px">
            <div><label class="form-label-sm">Listed Price (£)</label><input type="number" class="form-input" value="${listedPrice || ''}" placeholder="e.g. 12000" min="0" id="fin-listed" onchange="window._finListed(this.value)"></div>
            <div><label class="form-label-sm">APR (%)</label><input type="number" class="form-input" value="${apr}" step="0.1" min="0" max="30" id="fin-apr" onchange="window._finApr(this.value)"></div>
            <div><label class="form-label-sm">Term (months)</label><select class="form-select" id="fin-term" onchange="window._finTerm(this.value)">
              <option value="24">24 months</option><option value="36">36 months</option><option value="48" selected>48 months</option><option value="60">60 months</option>
            </select></div>
          </div>

          ${hasListed ? `
          <div style="background:${priceDiff > 0 ? '#FEF2F2' : '#F0FDF4'};border:1px solid ${priceDiff > 0 ? '#FECACA' : '#BBF7D0'};border-radius:8px;padding:10px;margin-bottom:12px">
            <div class="flex-between">
              <span class="text-sm">Listed Price vs Estimated Value</span>
              <span class="fw-700" style="color:${priceDiff > 0 ? '#DC2626' : '#16A34A'}">£${fmt(listedPrice)} vs £${fmt(est)} (${priceDiff > 0 ? '+' : ''}${priceDiffPct}%)</span>
            </div>
            <p class="text-xs mt-8">${priceDiff > 0 ? 'The listed price is £' + fmt(priceDiff) + ' above the estimated value. You may have room to negotiate.' : priceDiff < 0 ? 'The listed price is £' + fmt(Math.abs(priceDiff)) + ' below the estimate — could be a good deal.' : 'The listed price matches the estimated value.'}</p>
          </div>

          <p class="text-sm fw-600 mb-8">Finance on Listed Price (£${fmt(listedPrice)})</p>
          <table class="table mb-12">
            <thead><tr><th></th><th>HP</th><th>PCP</th><th>Cash</th></tr></thead>
            <tbody>
              <tr><td class="fw-600">Monthly</td><td>£${finList.hp.m}</td><td>£${finList.pcp.m}</td><td>—</td></tr>
              <tr><td class="fw-600">Total paid</td><td>£${fmt(finList.hp.t)}</td><td>£${fmt(finList.pcp.t)}</td><td>£${fmt(listedPrice)}</td></tr>
              <tr><td class="fw-600">Interest cost</td><td class="text-red">£${fmt(finList.hp.i)}</td><td class="text-red">£${fmt(finList.pcp.i)}</td><td class="text-green">£0</td></tr>
              <tr><td class="fw-600">True annual cost*</td><td class="fw-700">£${fmt(finList.hp.a)}</td><td class="fw-700">£${fmt(finList.pcp.a)}</td><td class="fw-700 text-green">£${fmt(finList.cash.a)}</td></tr>
            </tbody>
          </table>
          ` : ''}

          <p class="text-sm fw-600 mb-8">${hasListed ? 'Finance on Estimated Value' : 'Finance'} (£${fmt(est)})</p>
          <table class="table">
            <thead><tr><th></th><th>HP</th><th>PCP</th><th>Cash</th></tr></thead>
            <tbody>
              <tr><td class="fw-600">Monthly</td><td>£${finEst.hp.m}</td><td>£${finEst.pcp.m}</td><td>—</td></tr>
              <tr><td class="fw-600">Total paid</td><td>£${fmt(finEst.hp.t)}</td><td>£${fmt(finEst.pcp.t)}</td><td>£${fmt(est)}</td></tr>
              <tr><td class="fw-600">Interest cost</td><td class="text-red">£${fmt(finEst.hp.i)}</td><td class="text-red">£${fmt(finEst.pcp.i)}</td><td class="text-green">£0</td></tr>
              <tr><td class="fw-600">True annual cost*</td><td class="fw-700">£${fmt(finEst.hp.a)}</td><td class="fw-700">£${fmt(finEst.pcp.a)}</td><td class="fw-700 text-green">£${fmt(finEst.cash.a)}</td></tr>
            </tbody>
          </table>

          ${hasListed && priceDiff > 0 ? `
          <div class="alert alert-blue mt-8">
            <strong>Saving if you negotiate to estimated value:</strong> HP saves £${fmt(finList.hp.t - finEst.hp.t)} total (£${finList.hp.m - finEst.hp.m}/mo less). PCP saves £${fmt(finList.pcp.t - finEst.pcp.t)} total.
          </div>` : ''}

        </div>

        <!-- Commuter -->
        <div class="card">
          <div class="card-title">The Commuter's Reality</div>
          <label class="form-label-sm">Your weekly mileage</label>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <input type="range" min="20" max="500" value="${wkMiles}" style="flex:1;accent-color:#2563EB" id="fin-miles" oninput="window._finMiles(this.value)">
            <span class="fw-700" id="fin-miles-label">${wkMiles} mi</span>
          </div>
          <div class="grid-3" style="gap:6px;margin-bottom:10px">
            <div class="stat-box"><p class="stat-label">Weekly</p><p class="stat-value" style="font-size:16px">£${com.wk}</p></div>
            <div class="stat-box"><p class="stat-label">Monthly</p><p class="stat-value" style="font-size:16px">£${com.mo}</p></div>
            <div class="stat-box"><p class="stat-label">Yearly</p><p class="stat-value text-red" style="font-size:16px">£${fmt(com.yr)}</p></div>
          </div>
          <div style="font-size:12px;color:#334155">
            <div class="flex-between mb-8"><span>Est. ${com.isEv ? "efficiency" : "fuel economy"}</span><span class="fw-600">${com.isEv ? com.mpg + " MPGe" : com.mpg + " MPG"}</span></div>
            <div class="flex-between mb-8"><span>Road Tax (VED)</span><span class="fw-600">£${com.ved}/yr</span></div>
            ${com.prem > 0 ? `<div class="flex-between mb-8 text-red"><span>Premium Car Tax (list >£40k)</span><span class="fw-700">+£${com.prem}/yr</span></div>` : ""}
          </div>
        </div>


      </div>`;

    // Re-bind select values after render
    document.getElementById("fin-profile").value = profile;
    document.getElementById("fin-apr").value = apr;
    document.getElementById("fin-term").value = term;
  }

  // Event handlers
  window._finProfile = v => { profile = v; render(); };
  window._finApr = v => { apr = parseFloat(v) || 0; render(); };
  window._finTerm = v => { term = parseInt(v); render(); };
  window._finMiles = v => { wkMiles = parseInt(v); render(); };
  window._finListed = v => { listedPrice = parseInt(v) || 0; render(); };

  render();
})();
