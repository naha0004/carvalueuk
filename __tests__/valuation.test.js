/**
 * Unit tests for CarValue UK core logic.
 * Tests: valuation calculation, red flag detection, hidden costs calculator.
 */

// ── Valuation Calculation (mirrors valuator-form.tsx fallback) ──
function calculateFallbackValue(formData) {
  const basePrices = {
    'BMW': 25000, 'Mercedes-Benz': 27000, 'Audi': 24000,
    'Volkswagen': 18000, 'Ford': 15000, 'Vauxhall': 13000,
    'Toyota': 17000, 'Honda': 16000, 'Nissan': 14000,
    'Hyundai': 14000, 'Kia': 14500, 'Porsche': 55000,
    'Fiat': 11000, 'Tesla': 40000,
  }
  let value = basePrices[formData.make] || 15000
  const carAge = 2026 - parseInt(formData.year)
  value *= Math.pow(0.88, carAge)
  value -= formData.mileage * 0.08
  if (formData.fuelType === 'Electric') value *= 1.15
  if (formData.fuelType === 'Hybrid') value *= 1.08
  if (formData.transmission === 'Automatic') value *= 1.05
  if (formData.serviceHistory) value *= 1.08
  value += formData.motMonths * 50
  return Math.max(Math.round(value / 100) * 100, 1500)
}

// ── Red Flag Detection (mirrors valuation-result.tsx) ──
function getRedFlags(carDetails, askingPrice, estimatedValue) {
  estimatedValue = estimatedValue || 10000
  const flags = []
  const carAge = 2026 - parseInt(carDetails.year)
  const avg = carDetails.mileage / Math.max(carAge, 1)
  if (askingPrice && askingPrice < estimatedValue * 0.7)
    flags.push('Price is suspiciously low')
  if (avg < 3000 && carDetails.mileage > 10000)
    flags.push('Very low annual mileage — possible clocking')
  if (avg > 20000)
    flags.push('High annual mileage — likely ex-fleet')
  if (carDetails.motMonths !== undefined && carDetails.motMonths < 2)
    flags.push('MOT expires very soon')
  if (!carDetails.serviceHistory && estimatedValue > 10000)
    flags.push('Missing service history on a higher-value car')
  return flags
}

// ── Hidden Costs (mirrors valuation-result.tsx) ──
function calculateHiddenCosts(make, year, fuelType) {
  const carAge = 2026 - parseInt(year)
  let insurance = 800
  if (carAge < 3) insurance = 1200
  if (carAge > 10) insurance = 600
  if (make === 'BMW' || make === 'Audi') insurance += 300
  let tax = 180
  if (fuelType === 'Electric') tax = 0
  if (carAge < 2) tax = 600
  let fuel = 1500
  if (fuelType === 'Electric') fuel = 400
  if (fuelType === 'Diesel') fuel = 1300
  if (fuelType === 'Hybrid') fuel = 900
  let maintenance = 500
  if (carAge > 5) maintenance = 800
  if (carAge > 10) maintenance = 1200
  return { insurance, tax, fuel, maintenance, total: insurance + tax + fuel + maintenance }
}

// ═══════════════════════════════════════════════════════════════
// TESTS
// ═══════════════════════════════════════════════════════════════

describe('Valuation Calculation Engine', () => {
  test('returns positive value for typical car', () => {
    const v = calculateFallbackValue({ make: 'Ford', year: '2020', mileage: 40000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    expect(v).toBeGreaterThan(0)
    expect(v).toBeLessThan(50000)
  })

  test('newer cars valued higher than older', () => {
    const n = calculateFallbackValue({ make: 'Ford', year: '2023', mileage: 10000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    const o = calculateFallbackValue({ make: 'Ford', year: '2015', mileage: 10000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    expect(n).toBeGreaterThan(o)
  })

  test('lower mileage valued higher', () => {
    const lo = calculateFallbackValue({ make: 'Toyota', year: '2020', mileage: 20000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    const hi = calculateFallbackValue({ make: 'Toyota', year: '2020', mileage: 100000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    expect(lo).toBeGreaterThan(hi)
  })

  test('automatic adds premium', () => {
    const m = calculateFallbackValue({ make: 'BMW', year: '2020', mileage: 30000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    const a = calculateFallbackValue({ make: 'BMW', year: '2020', mileage: 30000, fuelType: 'Petrol', transmission: 'Automatic', serviceHistory: false, motMonths: 6 })
    expect(a).toBeGreaterThan(m)
  })

  test('electric adds premium', () => {
    const p = calculateFallbackValue({ make: 'Volkswagen', year: '2021', mileage: 20000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    const e = calculateFallbackValue({ make: 'Volkswagen', year: '2021', mileage: 20000, fuelType: 'Electric', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    expect(e).toBeGreaterThan(p)
  })

  test('service history adds premium', () => {
    const no = calculateFallbackValue({ make: 'Honda', year: '2019', mileage: 45000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    const yes = calculateFallbackValue({ make: 'Honda', year: '2019', mileage: 45000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: true, motMonths: 6 })
    expect(yes).toBeGreaterThan(no)
  })

  test('never below £1,500 minimum', () => {
    const v = calculateFallbackValue({ make: 'Fiat', year: '2005', mileage: 200000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 0 })
    expect(v).toBeGreaterThanOrEqual(1500)
  })

  test('premium brands valued higher', () => {
    const porsche = calculateFallbackValue({ make: 'Porsche', year: '2020', mileage: 30000, fuelType: 'Petrol', transmission: 'Automatic', serviceHistory: true, motMonths: 12 })
    const fiat = calculateFallbackValue({ make: 'Fiat', year: '2020', mileage: 30000, fuelType: 'Petrol', transmission: 'Automatic', serviceHistory: true, motMonths: 12 })
    expect(porsche).toBeGreaterThan(fiat)
  })

  test('MOT months increase value', () => {
    const z = calculateFallbackValue({ make: 'Ford', year: '2020', mileage: 40000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 0 })
    const f = calculateFallbackValue({ make: 'Ford', year: '2020', mileage: 40000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 12 })
    expect(f).toBeGreaterThan(z)
  })

  test('unknown make uses default base price', () => {
    const v = calculateFallbackValue({ make: 'UnknownBrand', year: '2020', mileage: 30000, fuelType: 'Petrol', transmission: 'Manual', serviceHistory: false, motMonths: 6 })
    expect(v).toBeGreaterThan(0)
  })
})

describe('Red Flag Detection', () => {
  test('flags suspiciously low price', () => {
    const f = getRedFlags({ year: '2020', mileage: 30000 }, 5000, 15000)
    expect(f.some(x => x.includes('suspiciously low'))).toBe(true)
  })

  test('flags possible clocking', () => {
    const f = getRedFlags({ year: '2015', mileage: 15000 })
    expect(f.some(x => x.includes('clocking'))).toBe(true)
  })

  test('flags high annual mileage', () => {
    const f = getRedFlags({ year: '2023', mileage: 80000 })
    expect(f.some(x => x.includes('ex-fleet'))).toBe(true)
  })

  test('flags low MOT', () => {
    const f = getRedFlags({ year: '2020', mileage: 30000, motMonths: 1 })
    expect(f.some(x => x.includes('MOT'))).toBe(true)
  })

  test('flags missing service history on valuable car', () => {
    const f = getRedFlags({ year: '2020', mileage: 30000, serviceHistory: false }, undefined, 15000)
    expect(f.some(x => x.includes('service history'))).toBe(true)
  })

  test('no flags for clean car', () => {
    const f = getRedFlags({ year: '2021', mileage: 25000, motMonths: 10, serviceHistory: true }, 12000, 11000)
    expect(f.length).toBe(0)
  })
})

describe('Hidden Costs Calculator', () => {
  test('premium brands have higher insurance', () => {
    expect(calculateHiddenCosts('BMW', '2020', 'Petrol').insurance)
      .toBeGreaterThan(calculateHiddenCosts('Ford', '2020', 'Petrol').insurance)
  })

  test('EVs have zero road tax', () => {
    expect(calculateHiddenCosts('Tesla', '2023', 'Electric').tax).toBe(0)
  })

  test('EVs have lower fuel costs', () => {
    expect(calculateHiddenCosts('Tesla', '2023', 'Electric').fuel)
      .toBeLessThan(calculateHiddenCosts('Ford', '2023', 'Petrol').fuel)
  })

  test('older cars cost more to maintain', () => {
    expect(calculateHiddenCosts('Ford', '2012', 'Petrol').maintenance)
      .toBeGreaterThan(calculateHiddenCosts('Ford', '2024', 'Petrol').maintenance)
  })

  test('total equals sum of components', () => {
    const c = calculateHiddenCosts('Toyota', '2020', 'Petrol')
    expect(c.total).toBe(c.insurance + c.tax + c.fuel + c.maintenance)
  })
})
