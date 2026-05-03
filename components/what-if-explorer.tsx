"use client"

import { useState, useEffect } from "react"

interface WhatIfExplorerProps {
  baseValues: {
    make: string
    year: number
    mileage: number
    fuelType: string
    transmission: string
    bodyType: string
    engineSize: number
    previousOwners: number
    serviceHistory: boolean
    motMonths: number
  }
  baseEstimate: number
}

export function WhatIfExplorer({ baseValues, baseEstimate }: WhatIfExplorerProps) {
  const [mileage, setMileage] = useState(baseValues.mileage)
  const [motMonths, setMotMonths] = useState(baseValues.motMonths)
  const [serviceHistory, setServiceHistory] = useState(baseValues.serviceHistory)
  const [livePrice, setLivePrice] = useState(baseEstimate)
  const [loading, setLoading] = useState(false)
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null)

  // Reset when base values change
  useEffect(() => {
    setMileage(baseValues.mileage)
    setMotMonths(baseValues.motMonths)
    setServiceHistory(baseValues.serviceHistory)
    setLivePrice(baseEstimate)
  }, [baseValues, baseEstimate])

  const fetchNewPrice = async (newMileage: number, newMot: number, newService: boolean) => {
    setLoading(true)
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          make: baseValues.make,
          year: baseValues.year,
          mileage: newMileage,
          fuel_type: baseValues.fuelType,
          transmission: baseValues.transmission,
          body_type: baseValues.bodyType || "Hatchback",
          engine_size: baseValues.engineSize || 1.6,
          previous_owners: baseValues.previousOwners || 2,
          service_history: newService,
          mot_months: newMot,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setLivePrice(data.estimated_value)
      }
    } catch {
      // Silently fail — keep current price
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (newMileage: number, newMot: number, newService: boolean) => {
    if (debounceTimer) clearTimeout(debounceTimer)
    const timer = setTimeout(() => {
      fetchNewPrice(newMileage, newMot, newService)
    }, 300)
    setDebounceTimer(timer)
  }

  const diff = livePrice - baseEstimate
  const diffPct = baseEstimate > 0 ? ((diff / baseEstimate) * 100).toFixed(1) : "0"

  const maxMileage = Math.max(baseValues.mileage * 2, 150000)

  return (
    <div style={{ marginBottom: "20px" }}>
      <b style={{ fontSize: "15px", color: "#0F172A" }}>
        <i className="fa fa-sliders" style={{ marginRight: "8px", color: "#2563EB" }}></i>
        What If? Price Explorer
      </b>
      <p style={{ fontSize: "13px", color: "#64748B", marginTop: "4px", marginBottom: "16px" }}>
        Drag the sliders to see how changes affect the valuation
      </p>

      {/* Live price display */}
      <div style={{
        textAlign: "center",
        padding: "16px",
        background: diff > 0 ? "#FEF2F2" : diff < 0 ? "#EFF6FF" : "#F8FAFC",
        border: `1px solid ${diff > 0 ? "#FECACA" : diff < 0 ? "#BFDBFE" : "#E2E8F0"}`,
        borderRadius: "10px",
        marginBottom: "20px",
        transition: "all 0.3s ease",
      }}>
        <div style={{ fontSize: "13px", color: "#64748B", marginBottom: "2px", fontWeight: 500 }}>
          {loading ? "Recalculating..." : "Adjusted Estimate"}
        </div>
        <div style={{ fontSize: "32px", fontWeight: 700, color: "#0F172A", transition: "all 0.3s" }}>
          £{livePrice.toLocaleString()}
        </div>
        {diff !== 0 && (
          <div style={{
            fontSize: "14px",
            fontWeight: 600,
            color: diff > 0 ? "#16A34A" : "#DC2626",
            marginTop: "4px",
          }}>
            {diff > 0 ? "+" : ""}£{diff.toLocaleString()} ({diff > 0 ? "+" : ""}{diffPct}%)
            {diff > 0 ? " ↑" : " ↓"} from original
          </div>
        )}
      </div>

      {/* Mileage slider */}
      <div style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
          <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Mileage</label>
          <span style={{ fontSize: "14px", fontWeight: 700, color: "#0F172A", fontFamily: "monospace" }}>
            {mileage.toLocaleString()} mi
          </span>
        </div>
        <input
          type="range"
          min={1000}
          max={maxMileage}
          step={1000}
          value={mileage}
          onChange={(e) => {
            const val = parseInt(e.target.value)
            setMileage(val)
            handleChange(val, motMonths, serviceHistory)
          }}
          style={{ width: "100%", accentColor: "#2563EB", cursor: "pointer" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94A3B8" }}>
          <span>1,000</span>
          <span style={{ color: "#2563EB", fontWeight: 600 }}>Current: {baseValues.mileage.toLocaleString()}</span>
          <span>{maxMileage.toLocaleString()}</span>
        </div>
      </div>

      {/* MOT slider */}
      <div style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
          <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>MOT Remaining</label>
          <span style={{ fontSize: "14px", fontWeight: 700, color: "#0F172A", fontFamily: "monospace" }}>
            {motMonths} months
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={12}
          step={1}
          value={motMonths}
          onChange={(e) => {
            const val = parseInt(e.target.value)
            setMotMonths(val)
            handleChange(mileage, val, serviceHistory)
          }}
          style={{ width: "100%", accentColor: "#2563EB", cursor: "pointer" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94A3B8" }}>
          <span>0</span>
          <span style={{ color: "#2563EB", fontWeight: 600 }}>Current: {baseValues.motMonths}</span>
          <span>12</span>
        </div>
      </div>

      {/* Service history toggle */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #E2E8F0" }}>
        <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Full Service History</label>
        <button
          onClick={() => {
            const val = !serviceHistory
            setServiceHistory(val)
            handleChange(mileage, motMonths, val)
          }}
          style={{
            width: "44px",
            height: "24px",
            borderRadius: "12px",
            border: "none",
            background: serviceHistory ? "#2563EB" : "#CBD5E1",
            cursor: "pointer",
            position: "relative",
            transition: "background 0.2s",
          }}
        >
          <div style={{
            width: "18px",
            height: "18px",
            borderRadius: "50%",
            background: "white",
            position: "absolute",
            top: "3px",
            left: serviceHistory ? "23px" : "3px",
            transition: "left 0.2s",
            boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
          }} />
        </button>
      </div>
    </div>
  )
}
