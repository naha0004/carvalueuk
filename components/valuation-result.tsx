"use client"

import { WhatIfExplorer } from "./what-if-explorer"
import { AffordabilityCalculator } from "./affordability-calculator"

interface FeatureImportance {
  feature: string
  label: string
  importance: number
  percentage: number
}

interface ValuationResultProps {
  estimatedValue: number
  askingPrice?: number
  featureImportances?: FeatureImportance[]
  carDetails: {
    make: string
    model: string
    year: string
    mileage: number
    fuelType: string
    transmission: string
    bodyType?: string
    motMonths?: number
    serviceHistory?: boolean
    previousOwners?: string
  }
  onSaveForComparison?: () => void
}

export function ValuationResult({ estimatedValue, askingPrice, featureImportances, carDetails, onSaveForComparison }: ValuationResultProps) {
  const lowRange = Math.round(estimatedValue * 0.9)
  const highRange = Math.round(estimatedValue * 1.1)

  const priceDifference = askingPrice ? askingPrice - estimatedValue : 0
  const percentageDiff = askingPrice ? ((priceDifference / estimatedValue) * 100).toFixed(1) : 0

  const getPriceVerdict = () => {
    if (!askingPrice) return null
    const diffPercent = (priceDifference / estimatedValue) * 100

    if (diffPercent < -10) return { label: "Great Deal", color: "#2563EB" }
    if (diffPercent < -5) return { label: "Good Price", color: "#2563EB" }
    if (diffPercent <= 5) return { label: "Fair Price", color: "#ff9800" }
    if (diffPercent <= 15) return { label: "Above Market", color: "#f44336" }
    return { label: "Overpriced", color: "#f44336" }
  }

  const verdict = getPriceVerdict()

  // RED FLAG DETECTOR
  const getRedFlags = () => {
    const flags: string[] = []
    const carAge = 2026 - parseInt(carDetails.year)
    const avgMileagePerYear = carDetails.mileage / Math.max(carAge, 1)
    
    if (askingPrice && askingPrice < estimatedValue * 0.7) {
      flags.push('Price is suspiciously low — could be damaged or clocked')
    }
    if (avgMileagePerYear < 3000 && carDetails.mileage > 10000) {
      flags.push('Very low annual mileage — possible clocking')
    }
    if (avgMileagePerYear > 20000) {
      flags.push('High annual mileage — likely ex-fleet or heavy use')
    }
    if (carDetails.motMonths !== undefined && carDetails.motMonths < 2) {
      flags.push('MOT expires very soon — could be hiding repairs')
    }
    if (!carDetails.serviceHistory && estimatedValue > 10000) {
      flags.push('Missing service history on a higher-value car')
    }
    if (carDetails.previousOwners && parseInt(carDetails.previousOwners) > carAge && carAge < 5) {
      flags.push('Multiple owners for a relatively new car')
    }
    
    return flags
  }

  // HIDDEN COSTS CALCULATOR
  const calculateHiddenCosts = () => {
    const carAge = 2026 - parseInt(carDetails.year)
    
    let insurance = 800
    if (carAge < 3) insurance = 1200
    if (carAge > 10) insurance = 600
    if (carDetails.make === 'BMW' || carDetails.make === 'Audi') insurance += 300
    
    let tax = 180
    if (carDetails.fuelType === 'Electric') tax = 0
    if (carAge < 2) tax = 600
    
    let fuelPerYear = 1500
    if (carDetails.fuelType === 'Electric') fuelPerYear = 400
    if (carDetails.fuelType === 'Diesel') fuelPerYear = 1300
    if (carDetails.fuelType === 'Hybrid') fuelPerYear = 900
    
    let maintenance = 500
    if (carAge > 5) maintenance = 800
    if (carAge > 10) maintenance = 1200
    if (carDetails.make === 'Land Rover' || carDetails.make === 'Jaguar') maintenance += 500
    
    const yearlyTotal = insurance + tax + fuelPerYear + maintenance
    
    return { insurance, tax, fuelPerYear, maintenance, yearlyTotal }
  }

  // TOTAL COST OF OWNERSHIP (3 years)
  const calculateTotalCostOfOwnership = () => {
    const costs = calculateHiddenCosts()
    const dep = calculateDepreciation()
    const purchasePrice = askingPrice || estimatedValue
    const runningCosts3yr = costs.yearlyTotal * 3
    const resaleValue = dep.y3
    const totalCost = purchasePrice + runningCosts3yr - resaleValue
    const depreciationLoss = purchasePrice - resaleValue
    const monthlyCost = Math.round(totalCost / 36)
    return { purchasePrice, runningCosts3yr, resaleValue, depreciationLoss, totalCost, monthlyCost }
  }

  // SIMILAR CARS NEARBY (mock)
  const generateSimilarListings = () => {
    const makes = ['Ford', 'Volkswagen', 'Toyota', 'Vauxhall', 'Hyundai', 'Kia', 'Nissan', 'Skoda', 'Peugeot', 'Mazda', 'Honda', 'Seat', 'Renault', 'BMW', 'Audi', 'Mercedes-Benz']
    const models: Record<string, string[]> = {
      Ford: ['Focus', 'Fiesta', 'Puma', 'Kuga'],
      Volkswagen: ['Golf', 'Polo', 'T-Roc', 'Tiguan'],
      Toyota: ['Yaris', 'Corolla', 'C-HR', 'RAV4'],
      Vauxhall: ['Corsa', 'Astra', 'Mokka', 'Grandland'],
      Hyundai: ['i10', 'i20', 'i30', 'Tucson'],
      Kia: ['Picanto', 'Ceed', 'Sportage', 'Niro'],
      Nissan: ['Micra', 'Juke', 'Qashqai', 'Leaf'],
      Skoda: ['Fabia', 'Octavia', 'Karoq', 'Kodiaq'],
      Peugeot: ['208', '308', '2008', '3008'],
      Mazda: ['Mazda2', 'Mazda3', 'CX-30', 'CX-5'],
      Honda: ['Jazz', 'Civic', 'HR-V', 'CR-V'],
      Seat: ['Ibiza', 'Leon', 'Arona', 'Ateca'],
      Renault: ['Clio', 'Captur', 'Megane', 'Kadjar'],
      BMW: ['1 Series', '2 Series', '3 Series', 'X1'],
      Audi: ['A1', 'A3', 'A4', 'Q3'],
      'Mercedes-Benz': ['A-Class', 'B-Class', 'C-Class', 'GLA'],
    }

    const carYear = parseInt(carDetails.year)
    const listings = []
    const usedMakes = new Set<string>()
    usedMakes.add(carDetails.make)

    // Seed a pseudo-random sequence from the estimated value
    let seed = estimatedValue
    const seededRandom = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }

    // Add one listing of the SAME make (different model or variant)
    const sameModels = models[carDetails.make]
    if (sameModels && sameModels.length > 0) {
      const modelIdx = Math.floor(seededRandom() * sameModels.length)
      const model = sameModels[modelIdx]
      const yearOffset = Math.floor(seededRandom() * 3) - 1
      const listYear = Math.min(2026, Math.max(2010, carYear + yearOffset))
      const mileageVariance = Math.round((seededRandom() - 0.5) * 20000)
      const listMileage = Math.max(5000, carDetails.mileage + mileageVariance)
      const priceVariance = Math.round((seededRandom() - 0.4) * estimatedValue * 0.25)
      const listPrice = Math.max(1500, estimatedValue + priceVariance)
      listings.push({
        make: carDetails.make,
        model,
        year: listYear,
        mileage: listMileage,
        price: Math.round(listPrice / 100) * 100,
        fuel: carDetails.fuelType,
        location: ['Birmingham', 'Manchester', 'Leeds', 'Bristol'][Math.floor(seededRandom() * 4)],
        daysListed: Math.floor(seededRandom() * 30) + 1,
      })
    }

    // Add 3 more listings from different makes
    const availableMakes = makes.filter(m => !usedMakes.has(m))
    for (let i = 0; i < 3 && availableMakes.length > 0; i++) {
      const makeIdx = Math.floor(seededRandom() * availableMakes.length)
      const make = availableMakes.splice(makeIdx, 1)[0]
      const makeModels = models[make] || ['Unknown']
      const model = makeModels[Math.floor(seededRandom() * makeModels.length)]
      const yearOffset = Math.floor(seededRandom() * 3) - 1
      const listYear = Math.min(2026, Math.max(2010, carYear + yearOffset))
      const mileageVariance = Math.round((seededRandom() - 0.5) * 25000)
      const listMileage = Math.max(5000, carDetails.mileage + mileageVariance)
      const priceVariance = Math.round((seededRandom() - 0.45) * estimatedValue * 0.3)
      const listPrice = Math.max(1500, estimatedValue + priceVariance)
      const fuelOptions = ['Petrol', 'Diesel', carDetails.fuelType]
      listings.push({
        make,
        model,
        year: listYear,
        mileage: listMileage,
        price: Math.round(listPrice / 100) * 100,
        fuel: fuelOptions[Math.floor(seededRandom() * fuelOptions.length)],
        location: ['London', 'Edinburgh', 'Cardiff', 'Nottingham', 'Southampton'][Math.floor(seededRandom() * 5)],
        daysListed: Math.floor(seededRandom() * 45) + 1,
      })
    }

    return listings
  }

  // DEAL SCORE
  const calculateDealScore = () => {
    let score = 50
    
    if (askingPrice) {
      const priceDiff = ((estimatedValue - askingPrice) / estimatedValue) * 100
      score += Math.min(Math.max(priceDiff * 2, -20), 30)
    }
    
    if (carDetails.serviceHistory) score += 10
    if (carDetails.motMonths) score += Math.min(carDetails.motMonths / 1.2, 10)
    
    const carAge = 2026 - parseInt(carDetails.year)
    const avgMileagePerYear = carDetails.mileage / Math.max(carAge, 1)
    if (avgMileagePerYear < 7000) score += 15
    else if (avgMileagePerYear < 12000) score += 10
    else if (avgMileagePerYear < 15000) score += 5
    
    return Math.min(Math.max(Math.round(score), 0), 100)
  }

  // DEPRECIATION
  const calculateDepreciation = () => {
    const carAge = 2026 - parseInt(carDetails.year)
    let rate1 = carAge < 2 ? 0.20 : 0.15
    let rate2 = carAge < 2 ? 0.15 : 0.12
    let rate3 = carAge < 2 ? 0.12 : 0.10
    
    if (carDetails.make === 'BMW' || carDetails.make === 'Mercedes-Benz' || carDetails.make === 'Audi') {
      rate1 += 0.03; rate2 += 0.03; rate3 += 0.02
    }
    if (carDetails.fuelType === 'Electric' || carDetails.fuelType === 'Hybrid') {
      rate1 -= 0.05; rate2 -= 0.04; rate3 -= 0.03
    }
    if (carDetails.mileage > 80000) {
      rate1 += 0.05; rate2 += 0.04; rate3 += 0.03
    }
    
    const y1 = Math.round(estimatedValue * (1 - rate1))
    const y2 = Math.round(y1 * (1 - rate2))
    const y3 = Math.round(y2 * (1 - rate3))
    
    return { y1, y2, y3 }
  }

  // NEGOTIATION TIPS
  const generateNegotiationTips = () => {
    const tips: string[] = []
    const carAge = 2026 - parseInt(carDetails.year)
    const avgMileagePerYear = carDetails.mileage / Math.max(carAge, 1)

    // Price-based tips
    if (askingPrice) {
      const diff = askingPrice - estimatedValue
      const diffPct = (diff / estimatedValue) * 100
      if (diffPct > 10) {
        tips.push(`The asking price is £${diff.toLocaleString()} above market value — you have strong grounds to negotiate down.`)
      } else if (diffPct > 5) {
        tips.push(`The car is slightly above market value. Try offering £${estimatedValue.toLocaleString()} as a starting point.`)
      } else if (diffPct < -5) {
        tips.push(`This is priced below market value — act quickly, but still inspect thoroughly.`)
      }
    }

    // Mileage-based tips
    if (avgMileagePerYear > 12000) {
      tips.push(`Higher-than-average annual mileage (${Math.round(avgMileagePerYear).toLocaleString()} mi/yr) — use this as leverage for a lower price.`)
    }
    if (avgMileagePerYear < 5000 && carAge > 3) {
      tips.push(`Unusually low mileage for the age — ask why. Could be genuine low use or a red flag.`)
    }

    // MOT tips
    if (carDetails.motMonths !== undefined) {
      if (carDetails.motMonths < 3) {
        tips.push(`MOT expires in ${carDetails.motMonths} month(s) — ask the seller to include a fresh MOT or reduce the price by £200–400.`)
      } else if (carDetails.motMonths >= 10) {
        tips.push(`Long MOT remaining (${carDetails.motMonths} months) — this is a positive sign and adds value.`)
      }
    }

    // Service history
    if (!carDetails.serviceHistory) {
      if (estimatedValue > 8000) {
        tips.push(`No service history on a £${estimatedValue.toLocaleString()} car — this should reduce the price by £500–800.`)
      } else {
        tips.push(`Missing service history — factor in potential maintenance surprises.`)
      }
    } else {
      tips.push(`Full service history is a strong selling point — less room to negotiate on maintenance concerns.`)
    }

    // Owner count
    if (carDetails.previousOwners && parseInt(carDetails.previousOwners) > 3) {
      tips.push(`${carDetails.previousOwners} previous owners is above average — ask why ownership changed frequently.`)
    }

    // General tip
    if (tips.length < 3) {
      tips.push(`Always request a test drive and independent inspection before committing.`)
    }

    return tips.slice(0, 5) // Cap at 5 tips
  }

  // EXPORT
  const exportReport = () => {
    const costs = calculateHiddenCosts()
    const dep = calculateDepreciation()
    const tco = calculateTotalCostOfOwnership()
    const similar = generateSimilarListings()
    const content = `CAR VALUATION REPORT
Generated: ${new Date().toLocaleDateString('en-GB')}

VEHICLE: ${carDetails.make} ${carDetails.model || ''} ${carDetails.year}
Mileage: ${carDetails.mileage.toLocaleString()} miles
Fuel: ${carDetails.fuelType} | Transmission: ${carDetails.transmission}

VALUATION: £${estimatedValue.toLocaleString()}
Range: £${lowRange.toLocaleString()} - £${highRange.toLocaleString()}
${askingPrice ? `Listed Price: £${askingPrice.toLocaleString()} (${priceDifference > 0 ? '+' : ''}£${priceDifference.toLocaleString()})` : ''}

DEAL SCORE: ${dealScore}/100

YEARLY RUNNING COSTS (est.)
Insurance: £${costs.insurance} | Tax: £${costs.tax} | Fuel: £${costs.fuelPerYear} | Maintenance: £${costs.maintenance}
Total: £${costs.yearlyTotal}/year

3-YEAR TOTAL COST OF OWNERSHIP
Purchase Price: £${tco.purchasePrice.toLocaleString()}
Running Costs (3 yrs): £${tco.runningCosts3yr.toLocaleString()}
Resale Value (Year 3): £${tco.resaleValue.toLocaleString()}
Depreciation Loss: £${tco.depreciationLoss.toLocaleString()}
TOTAL 3-YEAR COST: £${tco.totalCost.toLocaleString()} (£${tco.monthlyCost}/month)

DEPRECIATION
2027: £${dep.y1.toLocaleString()} | 2028: £${dep.y2.toLocaleString()} | 2029: £${dep.y3.toLocaleString()}

SIMILAR LISTINGS NEARBY
${similar.map((s, i) => `${i + 1}. ${s.year} ${s.make} ${s.model} — £${s.price.toLocaleString()} | ${s.mileage.toLocaleString()} mi | ${s.fuel} | ${s.location} (${s.daysListed}d ago)`).join('\n')}

This report is for guidance only.`
    
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `valuation-${carDetails.make}-${carDetails.year}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const redFlags = getRedFlags()
  const hiddenCosts = calculateHiddenCosts()
  const dealScore = calculateDealScore()
  const depreciation = calculateDepreciation()
  const totalCostOfOwnership = calculateTotalCostOfOwnership()
  const similarListings = generateSimilarListings()
  const negotiationTips = generateNegotiationTips()

  /* ── simple inline table style ── */
  const cellStyle: React.CSSProperties = { padding: "10px 14px", borderBottom: "1px solid #E2E8F0", fontSize: "14px", color: "#334155" }
  const headerCell: React.CSSProperties = { ...cellStyle, fontWeight: 600, backgroundColor: "#F8FAFC", color: "#0F172A" }

  return (
    <div style={{ marginTop: "28px", borderRadius: "12px", border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)", color: "white", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <b style={{ fontSize: "16px" }}>Valuation Results</b>
          {verdict && (
            <span style={{ marginLeft: "10px", backgroundColor: "rgba(255,255,255,0.2)", color: "white", padding: "3px 10px", borderRadius: "6px", fontSize: "12px", fontWeight: 600 }}>
              {verdict.label}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          {onSaveForComparison && (
            <button onClick={onSaveForComparison} style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.25)", color: "white", padding: "5px 12px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontWeight: 500 }}>
              <i className="fa fa-bookmark" style={{ marginRight: "4px" }}></i>Save
            </button>
          )}
          <button onClick={exportReport} style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.25)", color: "white", padding: "5px 12px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontWeight: 500 }}>
            <i className="fa fa-download" style={{ marginRight: "4px" }}></i>Export
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "24px", background: "white" }}>

        {/* Row 1: Main Value + Deal Score — full width */}
        <div style={{ textAlign: "center", padding: "24px", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", marginBottom: "20px" }}>
          <p style={{ color: "#64748B", fontSize: "13px", marginBottom: "4px", fontWeight: 500 }}>Estimated Market Value</p>
          <p style={{ fontSize: "36px", fontWeight: "bold", color: "#0F172A", margin: "4px 0" }}>£{estimatedValue.toLocaleString()}</p>
          <p style={{ color: "#94A3B8", fontSize: "13px" }}>Range: £{lowRange.toLocaleString()} – £{highRange.toLocaleString()}</p>
          <div style={{ marginTop: "16px", maxWidth: "400px", marginLeft: "auto", marginRight: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
              <span style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Deal Score</span>
              <span style={{ fontSize: "20px", fontWeight: 700, color: "#2563EB" }}>{dealScore}/100</span>
            </div>
            <div style={{ backgroundColor: "#E2E8F0", borderRadius: "6px", height: "8px", overflow: "hidden" }}>
              <div style={{ width: `${dealScore}%`, backgroundColor: "#2563EB", height: "100%", borderRadius: "6px" }}></div>
            </div>
            <p style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
              {dealScore >= 80 && "Good deal — hits most of the right marks."}
              {dealScore >= 60 && dealScore < 80 && "Decent option — some things to watch."}
              {dealScore >= 40 && dealScore < 60 && "Average — worth shopping around."}
              {dealScore < 40 && "Be careful — might be overpriced."}
            </p>
          </div>
        </div>

        {/* Red Flags */}
        {redFlags.length > 0 && (
          <div style={{ padding: "12px 16px", backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", marginBottom: "20px" }}>
            <b style={{ color: "#991B1B" }}><i className="fa fa-exclamation-triangle" style={{ marginRight: "6px" }}></i>Warning Signs</b>
            <ul style={{ paddingLeft: "20px", marginTop: "6px", fontSize: "13px", color: "#991B1B" }}>
              {redFlags.map((flag, i) => <li key={i} style={{ marginBottom: "3px" }}>{flag}</li>)}
            </ul>
          </div>
        )}

        {/* Price Comparison */}
        {askingPrice && (
          <div style={{ marginBottom: "20px" }}>
            <b style={{ fontSize: "14px", color: "#0F172A" }}>Price Comparison</b>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "8px" }}>
              <tbody>
                <tr><td style={headerCell}>Listed Price</td><td style={cellStyle}>£{askingPrice.toLocaleString()}</td></tr>
                <tr><td style={headerCell}>Our Estimate</td><td style={cellStyle}>£{estimatedValue.toLocaleString()}</td></tr>
                <tr><td style={headerCell}>Difference</td><td style={{ ...cellStyle, color: priceDifference > 0 ? "#DC2626" : "#2563EB", fontWeight: 600 }}>{priceDifference > 0 ? "+" : ""}£{priceDifference.toLocaleString()} ({percentageDiff}%)</td></tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Row 2: Feature Importance + What If — side by side */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
          <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "18px" }}>
            <b style={{ fontSize: "14px", color: "#0F172A" }}>What Influenced This Valuation</b>
            <p style={{ fontSize: "12px", color: "#64748B", marginTop: "4px", marginBottom: "12px" }}>How much each factor contributed</p>
            {featureImportances && featureImportances.length > 0 ? (
              <>
                {featureImportances.slice(0, 8).map((fi, index) => (
                  <div key={fi.feature} style={{ marginBottom: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "2px" }}>
                      <span style={{ color: "#334155" }}>{fi.label}</span>
                      <span style={{ color: "#64748B", fontWeight: 600 }}>{fi.percentage.toFixed(1)}%</span>
                    </div>
                    <div style={{ backgroundColor: "#E2E8F0", borderRadius: "4px", height: "10px", overflow: "hidden" }}>
                      <div style={{ width: `${Math.max(fi.percentage / featureImportances[0].percentage * 100, 3)}%`, backgroundColor: index < 3 ? "#2563EB" : index < 6 ? "#3B82F6" : "#93C5FD", height: "100%", borderRadius: "4px" }}></div>
                    </div>
                  </div>
                ))}
                <small style={{ color: "#94A3B8" }}>* Based on analysis of {'>'}13,000 UK listings.</small>
              </>
            ) : (
              <p style={{ color: "#94A3B8", fontSize: "13px" }}>Feature data unavailable.</p>
            )}
          </div>
          <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "18px" }}>
            <WhatIfExplorer baseValues={{ make: carDetails.make, year: parseInt(carDetails.year), mileage: carDetails.mileage, fuelType: carDetails.fuelType, transmission: carDetails.transmission, bodyType: carDetails.bodyType || "Hatchback", engineSize: 1.6, previousOwners: carDetails.previousOwners ? parseInt(carDetails.previousOwners) : 2, serviceHistory: carDetails.serviceHistory || false, motMonths: carDetails.motMonths || 6 }} baseEstimate={estimatedValue} />
          </div>
        </div>

        {/* Row 3: Costs + Affordability — side by side */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
          <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "18px" }}>
            <b style={{ fontSize: "14px", color: "#0F172A" }}>Running Costs & Ownership</b>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10px" }}>
              <tbody>
                <tr><td style={headerCell}>Insurance</td><td style={cellStyle}>£{hiddenCosts.insurance}/yr</td></tr>
                <tr><td style={headerCell}>Road Tax</td><td style={cellStyle}>£{hiddenCosts.tax}/yr</td></tr>
                <tr><td style={headerCell}>Fuel (10k mi)</td><td style={cellStyle}>£{hiddenCosts.fuelPerYear}/yr</td></tr>
                <tr><td style={headerCell}>Maintenance</td><td style={cellStyle}>£{hiddenCosts.maintenance}/yr</td></tr>
                <tr><td style={{ ...headerCell, fontWeight: 700 }}>Total/year</td><td style={{ ...cellStyle, fontWeight: 700, color: "#2563EB" }}>£{hiddenCosts.yearlyTotal.toLocaleString()}</td></tr>
              </tbody>
            </table>
            <div style={{ marginTop: "14px", padding: "12px", background: "#FEF3C7", border: "1px solid #FDE68A", borderRadius: "8px", textAlign: "center" }}>
              <p style={{ fontSize: "12px", color: "#92400E", marginBottom: "2px" }}>3-Year Total Cost of Ownership</p>
              <p style={{ fontSize: "24px", fontWeight: 700, color: "#92400E", margin: "2px 0" }}>£{totalCostOfOwnership.totalCost.toLocaleString()}</p>
              <p style={{ fontSize: "12px", color: "#A16207" }}>≈ £{totalCostOfOwnership.monthlyCost}/month</p>
            </div>
            <p style={{ fontSize: "13px", fontWeight: 600, color: "#0F172A", marginTop: "14px", marginBottom: "6px" }}>Depreciation Forecast</p>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={{ ...headerCell, fontSize: "12px" }}>Year</th><th style={{ ...headerCell, fontSize: "12px" }}>Value</th><th style={{ ...headerCell, fontSize: "12px" }}>Loss</th></tr></thead>
              <tbody>
                <tr><td style={cellStyle}>2027</td><td style={cellStyle}>£{depreciation.y1.toLocaleString()}</td><td style={{ ...cellStyle, color: "#DC2626" }}>-£{(estimatedValue - depreciation.y1).toLocaleString()}</td></tr>
                <tr><td style={cellStyle}>2028</td><td style={cellStyle}>£{depreciation.y2.toLocaleString()}</td><td style={{ ...cellStyle, color: "#DC2626" }}>-£{(estimatedValue - depreciation.y2).toLocaleString()}</td></tr>
                <tr><td style={cellStyle}>2029</td><td style={cellStyle}>£{depreciation.y3.toLocaleString()}</td><td style={{ ...cellStyle, color: "#DC2626" }}>-£{(estimatedValue - depreciation.y3).toLocaleString()}</td></tr>
              </tbody>
            </table>
          </div>
          <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "18px" }}>
            <AffordabilityCalculator estimatedValue={estimatedValue} yearlyRunningCosts={{ insurance: hiddenCosts.insurance, tax: hiddenCosts.tax, fuel: hiddenCosts.fuelPerYear, maintenance: hiddenCosts.maintenance, yearlyTotal: hiddenCosts.yearlyTotal }} />
          </div>
        </div>

        {/* Row 4: Similar Cars — full width */}
        <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "18px", marginBottom: "20px" }}>
          <b style={{ fontSize: "14px", color: "#0F172A" }}>Similar Listings Nearby</b>
          <p style={{ fontSize: "12px", color: "#64748B", marginTop: "4px", marginBottom: "10px" }}>Comparable cars currently on the market (mock data)</p>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr style={{ background: "#F8FAFC" }}><th style={headerCell}>Vehicle</th><th style={headerCell}>Mileage</th><th style={headerCell}>Price</th><th style={headerCell}>Location</th></tr></thead>
            <tbody>
              {similarListings.map((listing, index) => {
                const pd = listing.price - estimatedValue
                const pp = ((pd / estimatedValue) * 100).toFixed(0)
                return (<tr key={index}><td style={cellStyle}><b>{listing.year} {listing.make} {listing.model}</b><br /><span style={{ fontSize: "11px", color: "#94A3B8" }}>{listing.fuel}</span></td><td style={cellStyle}>{listing.mileage.toLocaleString()} mi</td><td style={cellStyle}><b>£{listing.price.toLocaleString()}</b><br /><span style={{ fontSize: "11px", color: pd > 0 ? "#DC2626" : "#2563EB" }}>{pd > 0 ? "+" : ""}£{pd.toLocaleString()} ({pp}%)</span></td><td style={cellStyle}>{listing.location}<br /><span style={{ fontSize: "11px", color: "#94A3B8" }}>{listing.daysListed}d ago</span></td></tr>)
              })}
            </tbody>
          </table>
        </div>

        {/* Row 5: Tips + Summary — side by side */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
          <div style={{ padding: "16px", backgroundColor: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: "10px" }}>
            <b style={{ fontSize: "14px", color: "#1E40AF" }}><i className="fa fa-handshake-o" style={{ marginRight: "6px" }}></i>Negotiation Tips</b>
            <ul style={{ paddingLeft: "18px", marginTop: "8px", fontSize: "13px", color: "#1E3A5F" }}>
              {negotiationTips.map((tip, i) => <li key={i} style={{ marginBottom: "5px", lineHeight: 1.4 }}>{tip}</li>)}
            </ul>
          </div>
          <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "16px" }}>
            <b style={{ fontSize: "14px", color: "#0F172A" }}>Vehicle Summary</b>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "8px" }}>
              <tbody>
                <tr><td style={headerCell}>Make</td><td style={cellStyle}>{carDetails.make}</td></tr>
                <tr><td style={headerCell}>Model</td><td style={cellStyle}>{carDetails.model || "N/A"}</td></tr>
                <tr><td style={headerCell}>Year</td><td style={cellStyle}>{carDetails.year}</td></tr>
                <tr><td style={headerCell}>Mileage</td><td style={cellStyle}>{carDetails.mileage.toLocaleString()} mi</td></tr>
                <tr><td style={headerCell}>Fuel</td><td style={cellStyle}>{carDetails.fuelType}</td></tr>
                <tr><td style={headerCell}>Transmission</td><td style={cellStyle}>{carDetails.transmission}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Disclaimer */}
        <div style={{ padding: "12px 16px", backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", fontSize: "12px", color: "#64748B", display: "flex", gap: "8px" }}>
          <i className="fa fa-info-circle" style={{ color: "#94A3B8", marginTop: "1px" }}></i>
          <span><b>Note:</b> Estimates based on UK market data. Running costs are rough estimates. Always inspect vehicles in person.</span>
        </div>

      </div>
    </div>
  )
}

