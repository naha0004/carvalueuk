"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { toast } from "sonner"
import { ValuationResult } from "./valuation-result"
import { ComparisonView } from "./comparison-view"

const carMakes = [
  "Audi",
  "BMW",
  "Citroen",
  "Dacia",
  "Fiat",
  "Ford",
  "Honda",
  "Hyundai",
  "Jaguar",
  "Kia",
  "Land Rover",
  "Lexus",
  "Mazda",
  "Mercedes-Benz",
  "MG",
  "Mini",
  "Nissan",
  "Peugeot",
  "Renault",
  "Seat",
  "Skoda",
  "Subaru",
  "Suzuki",
  "Tesla",
  "Toyota",
  "Vauxhall",
  "Volkswagen",
  "Volvo",
]

const fuelTypes = ["Petrol", "Diesel", "Hybrid", "Electric"]
const transmissionTypes = ["Manual", "Automatic"]
const bodyTypes = ["Hatchback", "Saloon", "Estate", "SUV", "Coupe", "Convertible", "MPV"]

interface FormData {
  make: string
  model: string
  year: string
  mileage: number
  fuelType: string
  transmission: string
  bodyType: string
  engineSize: string
  previousOwners: string
  motMonths: number
  serviceHistory: boolean
  askingPrice: string
  vrn: string
}

const initialFormData: FormData = {
  make: "",
  model: "",
  year: "",
  mileage: 50000,
  fuelType: "",
  transmission: "",
  bodyType: "",
  engineSize: "",
  previousOwners: "",
  motMonths: 12,
  serviceHistory: false,
  askingPrice: "",
  vrn: "",
}

/* ── inline styles (W3Schools-style, plain CSS) ── */
const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  border: "1px solid #ccc",
  borderRadius: "4px",
  fontSize: "14px",
  boxSizing: "border-box",
  fontFamily: "inherit",
}

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: "4px",
  fontWeight: "bold",
  fontSize: "14px",
  color: "#333",
}

export function ValuatorForm() {
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [showResult, setShowResult] = useState(false)
  const [isCalculating, setIsCalculating] = useState(false)
  const [savedCars, setSavedCars] = useState<any[]>([])
  const [motData, setMotData] = useState<any>(null)
  const [loadingMOT, setLoadingMOT] = useState(false)
  const [mlPrediction, setMlPrediction] = useState<number | null>(null)
  const [featureImportances, setFeatureImportances] = useState<any[]>([])

  // Load saved cars from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('savedCars')
    if (saved) {
      setSavedCars(JSON.parse(saved))
    }
  }, [])

  // Save to localStorage whenever savedCars changes
  useEffect(() => {
    localStorage.setItem('savedCars', JSON.stringify(savedCars))
  }, [savedCars])

  const fetchMOTData = async () => {
    if (!formData.vrn || formData.vrn.length < 5) {
      toast.error('Please enter a valid UK registration (e.g. AB12 CDE)')
      return
    }

    setLoadingMOT(true)
    
    try {
      const res = await fetch(`/api/mot?registration=${encodeURIComponent(formData.vrn)}`)
      
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }))
        if (res.status === 404) {
          toast.error('Vehicle not found. Check the registration and try again.')
        } else {
          toast.error(err.error || `MOT lookup failed (${res.status})`)
        }
        return
      }
      
      const motResponse = await res.json()
      setMotData(motResponse)
      
      // The DVSA API returns the vehicle at the top level with motTests array
      // Field names: registration, make, model, firstUsedDate, fuelType, primaryColour, motTests[]
      const make = motResponse.make || ''
      const model = motResponse.model || ''
      const firstUsedDate = motResponse.firstUsedDate || motResponse.manufactureDate || ''
      const fuelType = motResponse.fuelType || ''
      const motTests = motResponse.motTests || []
      
      // Auto-fill make
      if (make && !formData.make) {
        const makeMatch = carMakes.find(m => m.toUpperCase() === make.toUpperCase())
        if (makeMatch) updateFormData('make', makeMatch)
      }
      
      // Auto-fill model
      if (model && !formData.model) {
        // Capitalise first letter of each word for cleaner display
        const cleanModel = model.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
        updateFormData('model', cleanModel)
      }
      
      // Auto-fill year
      if (firstUsedDate && !formData.year) {
        const year = new Date(firstUsedDate).getFullYear().toString()
        updateFormData('year', year)
      }
      
      // Set mileage from latest MOT test
      if (motTests.length > 0 && motTests[0]?.odometerValue) {
        const mileage = parseInt(motTests[0].odometerValue)
        if (!isNaN(mileage)) updateFormData('mileage', mileage)
      }
      
      // Calculate MOT months remaining
      if (motTests.length > 0 && motTests[0]?.expiryDate) {
        const expiryDate = new Date(motTests[0].expiryDate)
        const now = new Date()
        const monthsRemaining = Math.floor((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30))
        updateFormData('motMonths', Math.max(0, monthsRemaining))
      }
      
      // Set fuel type
      if (fuelType) {
        const fuelMatch = fuelTypes.find(f => f.toLowerCase() === fuelType.toLowerCase())
        if (fuelMatch && !formData.fuelType) updateFormData('fuelType', fuelMatch)
      }
      
      const latestMileage = motTests[0]?.odometerValue || 'N/A'
      toast.success(`Loaded: ${make} ${model} — ${latestMileage} miles`)
      
    } catch (error) {
      console.error('MOT fetch error:', error)
      toast.error('Could not load MOT data. Try again or fill in manually.')
    } finally {
      setLoadingMOT(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCalculating(true)
    setMlPrediction(null)
    setFeatureImportances([])

    try {
      // Call the real ML backend
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          make: formData.make,
          year: parseInt(formData.year),
          mileage: formData.mileage,
          fuel_type: formData.fuelType,
          transmission: formData.transmission,
          body_type: formData.bodyType || 'Hatchback',
          engine_size: formData.engineSize ? parseFloat(formData.engineSize) : 1.6,
          previous_owners: formData.previousOwners ? parseInt(formData.previousOwners) : 2,
          service_history: formData.serviceHistory,
          mot_months: formData.motMonths,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setMlPrediction(data.estimated_value)
        setFeatureImportances(data.feature_importances || [])
        toast.success(`Valuation ready for your ${formData.make} ${formData.model || ''} ${formData.year}`)
      } else {
        // ML backend unavailable — fall back to client-side formula
        console.warn('ML API unavailable, using client-side fallback')
        toast.success(`Done! Results for your ${formData.make} ${formData.model || ''} ${formData.year}`)
      }
    } catch (error) {
      console.warn('ML API error, using client-side fallback:', error)
      toast.success(`Done! Results for your ${formData.make} ${formData.model || ''} ${formData.year}`)
    } finally {
      setIsCalculating(false)
      setShowResult(true)
    }
  }

  const handleReset = () => {
    setFormData(initialFormData)
    setShowResult(false)
    setMotData(null)
    setMlPrediction(null)
    setFeatureImportances([])
  }

  const handleSaveForComparison = () => {
    if (savedCars.length >= 3) {
      toast.warning('You can save up to 3 cars. Remove one to add another.')
      return
    }

    const dealScore = calculateDealScore()
    const estimatedVal = mlPrediction || calculateEstimatedValue()
    
    const newCar = {
      id: Date.now().toString(),
      make: formData.make,
      model: formData.model || 'Unknown',
      year: formData.year,
      mileage: formData.mileage,
      estimatedValue: estimatedVal,
      askingPrice: formData.askingPrice ? parseInt(formData.askingPrice) : undefined,
      dealScore,
      fuelType: formData.fuelType,
      transmission: formData.transmission,
    }

    setSavedCars([...savedCars, newCar])
    toast.success(`${newCar.make} ${newCar.model} saved (${savedCars.length + 1}/3)`)
  }

  const handleRemoveCar = (id: string) => {
    setSavedCars(savedCars.filter(car => car.id !== id))
  }

  const handleClearComparison = () => {
    setSavedCars([])
  }

  const calculateDealScore = () => {
    let score = 50
    const estimatedValue = calculateEstimatedValue()
    const askingPrice = formData.askingPrice ? parseInt(formData.askingPrice) : undefined
    
    if (askingPrice) {
      const priceDiff = ((estimatedValue - askingPrice) / estimatedValue) * 100
      score += Math.min(Math.max(priceDiff * 2, -20), 30)
    }
    
    if (formData.serviceHistory) score += 10
    if (formData.motMonths) score += Math.min(formData.motMonths / 1.2, 10)
    
    const carAge = 2026 - parseInt(formData.year)
    const avgMileagePerYear = formData.mileage / Math.max(carAge, 1)
    if (avgMileagePerYear < 7000) score += 15
    else if (avgMileagePerYear < 12000) score += 10
    else if (avgMileagePerYear < 15000) score += 5
    
    if (formData.previousOwners) {
      const owners = parseInt(formData.previousOwners)
      if (owners === 1) score += 5
      else if (owners === 2) score += 3
    }
    
    return Math.min(Math.max(Math.round(score), 0), 100)
  }

  const updateFormData = (field: keyof FormData, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (showResult) setShowResult(false)
  }

  const isFormValid = formData.make && formData.year && formData.fuelType && formData.transmission

  // Generate estimated value based on form inputs (mock calculation)
  const calculateEstimatedValue = () => {
    const baseValues: Record<string, number> = {
      Audi: 18000,
      BMW: 19000,
      Citroen: 9000,
      Dacia: 8000,
      Fiat: 9000,
      Ford: 12000,
      Honda: 13000,
      Hyundai: 11000,
      Jaguar: 22000,
      Kia: 12000,
      "Land Rover": 28000,
      Lexus: 20000,
      Mazda: 13000,
      "Mercedes-Benz": 21000,
      MG: 11000,
      Mini: 13000,
      Nissan: 12000,
      Peugeot: 10000,
      Renault: 9000,
      Seat: 11000,
      Skoda: 12000,
      Subaru: 14000,
      Suzuki: 10000,
      Tesla: 32000,
      Toyota: 14000,
      Vauxhall: 10000,
      Volkswagen: 14000,
      Volvo: 17000,
    }

    let value = baseValues[formData.make] || 15000

    // Year adjustment
    const currentYear = new Date().getFullYear()
    const carAge = currentYear - Number.parseInt(formData.year || "2020")
    value -= carAge * 800

    // Mileage adjustment
    value -= (formData.mileage / 10000) * 500

    // Fuel type adjustment
    if (formData.fuelType === "Electric") value += 3000
    if (formData.fuelType === "Hybrid") value += 1500

    // Transmission adjustment
    if (formData.transmission === "Automatic") value += 1000

    // Service history
    if (formData.serviceHistory) value += 800

    // MOT adjustment
    value += formData.motMonths * 50

    return Math.max(Math.round(value / 100) * 100, 1500)
  }

  return (
    <section id="valuator" style={{ padding: "64px 24px", background: "#F8FAFC" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <h2 style={{ textAlign: "center", fontSize: "28px", fontWeight: 700, color: "#0F172A", marginBottom: "6px", letterSpacing: "-0.5px" }}>
          Check a Car&apos;s Value
        </h2>
        <p style={{ textAlign: "center", color: "#64748B", marginBottom: "28px", fontSize: "15px" }}>
          Fill in the details below and click &quot;Get Valuation&quot;
        </p>

        {/* Form Card */}
        <div style={{ background: "white", borderRadius: "12px", border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>

          {/* Card header */}
          <div style={{ padding: "14px 20px", borderBottom: "1px solid #E2E8F0", display: "flex", alignItems: "center", gap: "8px" }}>
            <b style={{ color: "#0F172A", fontSize: "15px" }}>Vehicle Details</b>
            <span style={{ color: "#94A3B8", fontSize: "13px" }}>— the more you fill in, the better the estimate</span>
          </div>

          {/* Form body */}
          <div style={{ padding: "20px" }}>
            <form onSubmit={handleSubmit}>

              {/* VRN Lookup */}
              <div style={{ backgroundColor: "#f9f9f9", border: "1px solid #ddd", padding: "12px", marginBottom: "20px", borderRadius: "4px" }}>
                <label style={{ ...labelStyle, marginBottom: "6px" }}>
                  <i className="fa fa-search" style={{ marginRight: "6px", color: "#2563EB" }}></i>
                  Registration Lookup
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="e.g. AB12 CDE"
                    value={formData.vrn}
                    onChange={(e) => updateFormData("vrn", e.target.value.toUpperCase())}
                    maxLength={8}
                    style={{ ...inputStyle, fontFamily: "monospace", textTransform: "uppercase", flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={fetchMOTData}
                    disabled={loadingMOT || !formData.vrn}
                    className="w3-button w3-light-grey w3-border"
                    style={{ whiteSpace: "nowrap", fontSize: "13px" }}
                  >
                    {loadingMOT ? 'Loading...' : 'Look Up'}
                  </button>
                </div>
                <small style={{ color: "#888" }}>Enter a UK reg to auto-fill details from MOT records</small>
              </div>

              {/* Row 1: Make, Model, Year */}
              <div className="w3-row-padding" style={{ margin: "0 -8px 16px" }}>
                <div className="w3-third">
                  <label htmlFor="make" style={labelStyle}>Make *</label>
                  <select
                    id="make"
                    value={formData.make}
                    onChange={(e) => updateFormData("make", e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select --</option>
                    {carMakes.map((make) => (
                      <option key={make} value={make}>{make}</option>
                    ))}
                  </select>
                </div>
                <div className="w3-third">
                  <label htmlFor="model" style={labelStyle}>Model</label>
                  <input
                    id="model"
                    type="text"
                    placeholder="e.g. Focus, Golf"
                    value={formData.model}
                    onChange={(e) => updateFormData("model", e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div className="w3-third">
                  <label htmlFor="year" style={labelStyle}>Year *</label>
                  <select
                    id="year"
                    value={formData.year}
                    onChange={(e) => updateFormData("year", e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select --</option>
                    {Array.from({ length: 20 }, (_, i) => 2026 - i).map((year) => (
                      <option key={year} value={year.toString()}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mileage — plain number input instead of slider */}
              <div style={{ marginBottom: "16px" }}>
                <label htmlFor="mileage" style={labelStyle}>Mileage</label>
                <input
                  id="mileage"
                  type="number"
                  value={formData.mileage}
                  onChange={(e) => updateFormData("mileage", parseInt(e.target.value) || 0)}
                  min={0}
                  max={200000}
                  step={1000}
                  style={inputStyle}
                />
                <small style={{ color: "#888" }}>Enter the mileage shown on the odometer</small>
              </div>

              {/* Row 2: Fuel, Transmission, Body, Engine */}
              <div className="w3-row-padding" style={{ margin: "0 -8px 16px" }}>
                <div className="w3-quarter">
                  <label htmlFor="fuelType" style={labelStyle}>Fuel Type *</label>
                  <select
                    id="fuelType"
                    value={formData.fuelType}
                    onChange={(e) => updateFormData("fuelType", e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select --</option>
                    {fuelTypes.map((fuel) => (
                      <option key={fuel} value={fuel}>{fuel}</option>
                    ))}
                  </select>
                </div>
                <div className="w3-quarter">
                  <label htmlFor="transmission" style={labelStyle}>Transmission *</label>
                  <select
                    id="transmission"
                    value={formData.transmission}
                    onChange={(e) => updateFormData("transmission", e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select --</option>
                    {transmissionTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="w3-quarter">
                  <label htmlFor="bodyType" style={labelStyle}>Body Type</label>
                  <select
                    id="bodyType"
                    value={formData.bodyType}
                    onChange={(e) => updateFormData("bodyType", e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select --</option>
                    {bodyTypes.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="w3-quarter">
                  <label htmlFor="engineSize" style={labelStyle}>Engine Size</label>
                  <input
                    id="engineSize"
                    type="text"
                    placeholder="e.g. 1.6"
                    value={formData.engineSize}
                    onChange={(e) => updateFormData("engineSize", e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              {/* Row 3: Owners, MOT, Price */}
              <div className="w3-row-padding" style={{ margin: "0 -8px 16px" }}>
                <div className="w3-third">
                  <label htmlFor="previousOwners" style={labelStyle}>Previous Owners</label>
                  <select
                    id="previousOwners"
                    value={formData.previousOwners}
                    onChange={(e) => updateFormData("previousOwners", e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select --</option>
                    {["1", "2", "3", "4", "5+"].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div className="w3-third">
                  <label htmlFor="motMonths" style={labelStyle}>MOT Remaining (months)</label>
                  <input
                    id="motMonths"
                    type="number"
                    value={formData.motMonths}
                    onChange={(e) => updateFormData("motMonths", parseInt(e.target.value) || 0)}
                    min={0}
                    max={12}
                    style={inputStyle}
                  />
                </div>
                <div className="w3-third">
                  <label htmlFor="askingPrice" style={labelStyle}>Listed Price (£)</label>
                  <input
                    id="askingPrice"
                    type="number"
                    placeholder="e.g. 12500"
                    value={formData.askingPrice}
                    onChange={(e) => updateFormData("askingPrice", e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              {/* Service History — plain checkbox */}
              <div style={{ marginBottom: "20px", padding: "10px", backgroundColor: "#f9f9f9", border: "1px solid #ddd", borderRadius: "4px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "14px" }}>
                  <input
                    type="checkbox"
                    checked={formData.serviceHistory}
                    onChange={(e) => updateFormData("serviceHistory", e.target.checked)}
                    style={{ width: "16px", height: "16px" }}
                  />
                  Full Service History
                  <span style={{ color: "#888", fontWeight: "normal" }}>— vehicle has complete service records</span>
                </label>
              </div>

              {/* Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  onClick={handleReset}
                  className="w3-button w3-white w3-border"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  disabled={!isFormValid || isCalculating}
                  className="w3-button w3-blue"
                  style={{ minWidth: "140px" }}
                >
                  {isCalculating ? 'Calculating...' : 'Get Valuation'}
                </button>
              </div>

            </form>
          </div>
        </div>

        {/* Results Section */}
        {showResult && (
          <ValuationResult
            estimatedValue={mlPrediction || calculateEstimatedValue()}
            askingPrice={formData.askingPrice ? Number.parseInt(formData.askingPrice) : undefined}
            featureImportances={featureImportances}
            carDetails={{
              make: formData.make,
              model: formData.model,
              year: formData.year,
              mileage: formData.mileage,
              fuelType: formData.fuelType,
              transmission: formData.transmission,
              bodyType: formData.bodyType,
              motMonths: formData.motMonths,
              serviceHistory: formData.serviceHistory,
              previousOwners: formData.previousOwners,
            }}
            onSaveForComparison={handleSaveForComparison}
          />
        )}

        {/* Comparison View */}
        <ComparisonView
          savedCars={savedCars}
          onRemove={handleRemoveCar}
          onClear={handleClearComparison}
        />
      </div>
    </section>
  )
}
