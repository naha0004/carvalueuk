// app.js - shared stuff used on every page

const API_BASE = window.location.origin;


// makes the nav bar at the top
function getNav(activePage) {
  const pages = [
    { href: "/", label: "Valuator", id: "valuator" },
    { href: "/financial", label: "Financial", id: "financial" },
    { href: "/costs", label: "Running Costs", id: "costs" },
    { href: "/compare", label: "Compare", id: "compare" },
    { href: "/explore", label: "What-If", id: "explore" },
  ];
  return `
    <header class="header">
      <div class="header-inner">
        <a href="/" class="header-logo">CarValue UK</a>
        <nav class="header-nav">
          ${pages.map(p => `<a href="${p.href}" class="${p.id === activePage ? 'active' : ''}">${p.label}</a>`).join("")}
        </nav>
      </div>
    </header>`;
}



// puts the nav on the page
function initPage(activePage) {
  document.getElementById("nav-slot").innerHTML = getNav(activePage);
}


// gets the car info we saved earlier
function getCarData() {
  try { return JSON.parse(localStorage.getItem("carData")) || null; }
  catch { return null; }
}

// saves the car info so other pages can use it
function setCarData(data) {
  localStorage.setItem("carData", JSON.stringify(data));
}

// gets all the cars the user saved for comparing
function getSavedCars() {
  try { return JSON.parse(localStorage.getItem("savedCars")) || []; }
  catch { return []; }
}

// adds a car to the saved list (no duplicates)
function saveCar(car) {
  const saved = getSavedCars();
  // only skip if it's the exact same car (same make, model, year, mileage, and price)
  const exists = saved.findIndex(s =>
    s.make === car.make && s.model === car.model && s.year === car.year &&
    s.mileage === car.mileage && s.asking_price === car.asking_price
  );
  if (exists >= 0) saved[exists] = car;
  else saved.push(car);
  localStorage.setItem("savedCars", JSON.stringify(saved));
}

// deletes a car from the saved list
function removeSavedCar(index) {
  const saved = getSavedCars();
  saved.splice(index, 1);
  localStorage.setItem("savedCars", JSON.stringify(saved));
}

// removes all saved cars
function clearSavedCars() {
  localStorage.removeItem("savedCars");
}


// sends car details to the backend and gets back a price
async function predictPrice(formData) {
  const resp = await fetch(`${API_BASE}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: "ML API error" }));
    const msg = typeof err.detail === "string" ? err.detail : Array.isArray(err.detail) ? err.detail.map(e => e.msg || e).join(", ") : JSON.stringify(err.detail);
    throw new Error(msg || `API returned ${resp.status}`);
  }
  return resp.json();
}

// looks up a car's MOT history by reg number
async function lookupMOT(registration) {
  const resp = await fetch(`${API_BASE}/mot/${encodeURIComponent(registration)}`);
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: "MOT lookup failed" }));
    throw new Error(err.detail || `MOT API returned ${resp.status}`);
  }
  return resp.json();
}


const MAKE_PREMIUM = {
  'Fiat': -6, 'Citroen': -5, 'Suzuki': -5, 'Vauxhall': -3, 'Hyundai': -3,
  'Kia': -3, 'Peugeot': -3, 'Renault': -2, 'SEAT': -1, 'Skoda': -1,
  'Ford': -1, 'Mazda': 0, 'Nissan': 0, 'Toyota': 0, 'Honda': 1,
  'MG': 0, 'Volkswagen': 3, 'Mini': 4, 'Volvo': 5,
  'BMW': 10, 'Audi': 9, 'Mercedes-Benz': 12, 'Jaguar': 14,
  'Lexus': 8, 'Land Rover': 15, 'Porsche': 18, 'Tesla': 16, 'Mitsubishi': -2,
};
const BODY_GROUP_MOD = { 'Hatchback': -2, 'Saloon': 0, 'Estate': 1, 'SUV': 3, 'Coupe': 4, 'Convertible': 5, 'MPV': 1 };
const FUEL_GROUP_MOD = { 'Petrol': 0, 'Diesel': 1, 'Hybrid': -1, 'Electric': 3 };
const THEFT_RISK = { 'Land Rover': 5, 'BMW': 3, 'Mercedes-Benz': 3, 'Audi': 2, 'Jaguar': 2, 'Hyundai': 2, 'Kia': 2, 'Tesla': 2 };

// works out the insurance group (1-50) as a fallback
function calculateInsuranceGroup(make, value, bodyType, fuelType, age) {
  const valueScore = Math.min(20, Math.max(0, Math.round(value / 2500)));
  const makeMod = MAKE_PREMIUM[make] || 0;
  const bodyMod = BODY_GROUP_MOD[bodyType] || 0;
  const fuelMod = FUEL_GROUP_MOD[fuelType] || 0;
  const theftMod = THEFT_RISK[make] || 0;
  const ageMod = age > 10 ? -3 : age > 5 ? -1 : 0;
  const perfMod = (['BMW','Audi','Mercedes-Benz','Porsche','Jaguar'].includes(make) && ['Coupe','Convertible'].includes(bodyType)) ? 3 : 0;
  return Math.min(50, Math.max(1, valueScore + makeMod + bodyMod + fuelMod + theftMod + ageMod + perfMod));
}


const MAKE_RETENTION = {
  'Toyota': 0.82, 'Porsche': 0.80, 'Lexus': 0.85, 'Land Rover': 0.88, 'Tesla': 0.85,
  'Honda': 0.90, 'Suzuki': 0.90, 'BMW': 0.95, 'Audi': 0.95, 'Mazda': 0.92,
  'Volkswagen': 0.93, 'Ford': 1.0, 'Hyundai': 1.0, 'Kia': 0.95, 'Nissan': 1.0,
  'Mini': 0.92, 'Volvo': 0.97, 'Skoda': 0.97, 'SEAT': 1.02,
  'Vauxhall': 1.05, 'Peugeot': 1.08, 'Renault': 1.10, 'Citroen': 1.12,
  'Fiat': 1.15, 'Jaguar': 1.10, 'Mercedes-Benz': 0.96, 'MG': 1.08, 'Mitsubishi': 1.05,
};
const FUEL_DEP_MOD = { 'Petrol': 1.0, 'Diesel': 1.12, 'Hybrid': 0.90, 'Electric': 0.88 };
const BODY_DEP_MOD = { 'SUV': 0.90, 'Hatchback': 1.0, 'Saloon': 1.02, 'Estate': 1.0, 'Coupe': 1.05, 'Convertible': 1.08, 'MPV': 1.10 };

// works out how fast the car loses value each year
function getDepreciationRate(make, fuelType, bodyType, age, mileage) {
  const baseRate = age < 1 ? 0.25 : age < 3 ? 0.15 : age < 5 ? 0.12 : age < 8 ? 0.08 : 0.05;
  return baseRate * (MAKE_RETENTION[make] || 1.0) * (FUEL_DEP_MOD[fuelType] || 1.0)
    * (BODY_DEP_MOD[bodyType] || 1.0) * (mileage > 100000 ? 1.15 : mileage > 60000 ? 1.05 : 1.0);
}


const VOLATILITY_ALERTS = {
  'Land Rover': 'Range Rover & Defender models have seen 40%+ insurance hikes due to keyless entry theft in 2024-25.',
  'Hyundai': 'Some Hyundai models affected by the "Kia Boys" vulnerability — check with insurer.',
  'Kia': 'Some Kia models affected by USB ignition vulnerability — premiums may be elevated.',
  'BMW': 'Keyless entry models (especially X5, X6) have elevated theft premiums in urban areas.',
  'Mercedes-Benz': 'Higher-end models (AMG, S-Class) carry theft surcharges in many postcodes.',
};

const LIQUIDITY = {
  'Ford': 9, 'Volkswagen': 9, 'Toyota': 10, 'BMW': 8, 'Audi': 8,
  'Mercedes-Benz': 7, 'Vauxhall': 8, 'Hyundai': 7, 'Kia': 7,
  'Honda': 8, 'Nissan': 7, 'Mazda': 6, 'Peugeot': 6, 'Renault': 5,
  'Citroen': 5, 'SEAT': 6, 'Skoda': 7, 'Volvo': 6, 'Jaguar': 4,
  'Land Rover': 5, 'Mini': 7, 'Fiat': 5, 'Suzuki': 6,
  'Mitsubishi': 5, 'Lexus': 6, 'Porsche': 7, 'Tesla': 6, 'MG': 5,
};

// rough guess at the car's MPG
function getAvgMpg(fuelType, bodyType) {
  const base = { 'Petrol': 38, 'Diesel': 48, 'Hybrid': 55, 'Electric': 130 };
  const mod = { 'Hatchback': 1.05, 'Saloon': 1.0, 'Estate': 0.95, 'SUV': 0.85, 'Coupe': 1.0, 'Convertible': 0.95, 'MPV': 0.9 };
  return Math.round((base[fuelType] || 38) * (mod[bodyType] || 1.0));
}


// checks for dodgy signs like clocking or weird pricing
function getRedFlags(car, askingPrice, estimatedValue) {
  const flags = [];
  const age = 2026 - parseInt(car.year);
  const avg = car.mileage / Math.max(age, 1);
  if (askingPrice && askingPrice < estimatedValue * 0.7) flags.push("Price is suspiciously low");
  if (avg < 3000 && car.mileage > 10000) flags.push("Very low annual mileage — possible clocking");
  if (avg > 20000) flags.push("High annual mileage — likely ex-fleet");
  if (car.mot_months !== undefined && car.mot_months === 0) flags.push("MOT has expired — car cannot legally be driven");
  else if (car.mot_months !== undefined && car.mot_months < 2) flags.push("MOT expires very soon — factor in renewal cost");
  if (!car.service_history && estimatedValue > 10000) flags.push("Missing service history on a higher-value car");
  return flags;
}


// adds commas to numbers e.g. 12000 becomes 12,000
function fmt(n) { return Number(n).toLocaleString("en-GB"); }
function pct(n) { return Math.round(n * 100); }


// saves the MOT test results
function setMotHistory(tests) {
  localStorage.setItem("motHistory", JSON.stringify(tests));
}
// gets the saved MOT results
function getMotHistory() {
  try { return JSON.parse(localStorage.getItem("motHistory")) || []; }
  catch { return []; }
}


// goes through the MOT history and works out a reliability score
function analyseMotHistory(motTests) {
  if (!motTests || motTests.length === 0) return null;

  // Sort oldest first
  const sorted = [...motTests].sort((a, b) => {
    const da = a.completedDate || a.completed_date || "";
    const db = b.completedDate || b.completed_date || "";
    return da.localeCompare(db);
  });

  // Pass/fail counts
  const results = sorted.map(t => (t.testResult || t.test_result || "").toUpperCase());
  const passes = results.filter(r => r === "PASSED").length;
  const fails = results.filter(r => r === "FAILED").length;
  const total = results.length;
  const passRate = total > 0 ? Math.round((passes / total) * 100) : 0;

  // Collect all failure reasons and advisories
  const allIssues = [];
  const failureItems = [];
  const advisoryItems = [];
  sorted.forEach(test => {
    const defects = test.defects || test.rfrAndComments || [];
    if (Array.isArray(defects)) {
      defects.forEach(d => {
        const text = (d.text || d.comment || d.description || "").toLowerCase().trim();
        const type = (d.type || d.deficiencyType || "").toUpperCase();
        if (!text) return;
        allIssues.push(text);
        if (type.includes("FAIL") || type === "DANGEROUS" || type === "MAJOR") failureItems.push(text);
        else advisoryItems.push(text);
      });
    }
  });

  // Find recurring issues (appear 2+ times)
  const issueCounts = {};
  allIssues.forEach(issue => {
    // Normalise: strip specific measurements, keep general description
    const key = issue.replace(/[0-9.]+\s*(mm|%|cm)/g, "").replace(/\s+/g, " ").trim().substring(0, 80);
    issueCounts[key] = (issueCounts[key] || 0) + 1;
  });
  const recurring = Object.entries(issueCounts)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([issue, count]) => ({ issue, count }));

  // Mileage consistency check
  const mileages = sorted
    .map(t => ({ date: t.completedDate || t.completed_date || "", miles: parseInt(t.odometerValue || t.odometer_value || 0) }))
    .filter(m => m.miles > 0);
  let mileageFlag = null;
  for (let i = 1; i < mileages.length; i++) {
    if (mileages[i].miles < mileages[i - 1].miles) {
      mileageFlag = `Mileage dropped from ${fmt(mileages[i - 1].miles)} to ${fmt(mileages[i].miles)} between tests — possible clocking`;
      break;
    }
  }

  // Build timeline
  const timeline = sorted.map(t => {
    const date = (t.completedDate || t.completed_date || "").replace(/\./g, "/");
    const result = (t.testResult || t.test_result || "").toUpperCase();
    const miles = parseInt(t.odometerValue || t.odometer_value || 0);
    const defects = t.defects || t.rfrAndComments || [];
    const defectCount = Array.isArray(defects) ? defects.length : 0;
    return { date, result, miles, defectCount };
  });

  // Reliability score out of 10
  let score = 10;
  if (passRate < 100) score -= Math.round((100 - passRate) / 20); // -1 per 20% fail rate
  if (recurring.length > 3) score -= 2; // lots of recurring issues
  else if (recurring.length > 0) score -= 1;
  if (mileageFlag) score -= 3; // clocking is serious
  if (fails > 2) score -= 1;
  score = Math.max(1, Math.min(10, score));

  const scoreLabel = score >= 8 ? "Good" : score >= 5 ? "Fair" : "Poor";
  const scoreColor = score >= 8 ? "#16A34A" : score >= 5 ? "#D97706" : "#DC2626";

  return {
    total, passes, fails, passRate,
    failureItems: failureItems.length, advisoryItems: advisoryItems.length,
    recurring, mileageFlag, mileages, timeline,
    score, scoreLabel, scoreColor,
  };
}
