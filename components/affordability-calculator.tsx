"use client"

import { useState } from "react"

interface AffordabilityCalculatorProps {
  estimatedValue: number
  yearlyRunningCosts: {
    insurance: number
    tax: number
    fuel: number
    maintenance: number
    yearlyTotal: number
  }
}

export function AffordabilityCalculator({ estimatedValue, yearlyRunningCosts }: AffordabilityCalculatorProps) {
  const [monthlyBudget, setMonthlyBudget] = useState("")
  const [depositAmount, setDepositAmount] = useState("")
  const [financeMonths, setFinanceMonths] = useState("48")

  const budget = parseInt(monthlyBudget) || 0
  const deposit = parseInt(depositAmount) || 0
  const months = parseInt(financeMonths) || 48

  // Finance calculation (representative APR 7.9%)
  const apr = 0.079
  const amountToFinance = Math.max(estimatedValue - deposit, 0)
  const monthlyRate = apr / 12
  const monthlyPayment = amountToFinance > 0
    ? (amountToFinance * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1)
    : 0

  // Monthly running costs
  const monthlyInsurance = Math.round(yearlyRunningCosts.insurance / 12)
  const monthlyTax = Math.round(yearlyRunningCosts.tax / 12)
  const monthlyFuel = Math.round(yearlyRunningCosts.fuel / 12)
  const monthlyMaintenance = Math.round(yearlyRunningCosts.maintenance / 12)
  const monthlyRunning = monthlyInsurance + monthlyTax + monthlyFuel + monthlyMaintenance
  const totalMonthly = Math.round(monthlyPayment) + monthlyRunning

  const canAfford = budget > 0 && totalMonthly <= budget
  const remaining = budget - totalMonthly
  const budgetUsedPct = budget > 0 ? Math.min((totalMonthly / budget) * 100, 100) : 0

  const costs = [
    { label: "Finance", amount: Math.round(monthlyPayment), color: "#2563EB", icon: "fa-credit-card" },
    { label: "Insurance", amount: monthlyInsurance, color: "#7C3AED", icon: "fa-shield-halved" },
    { label: "Fuel", amount: monthlyFuel, color: "#F59E0B", icon: "fa-gas-pump" },
    { label: "Tax", amount: monthlyTax, color: "#10B981", icon: "fa-file-invoice" },
    { label: "Maintenance", amount: monthlyMaintenance, color: "#EF4444", icon: "fa-wrench" },
  ]

  return (
    <div style={{ marginBottom: "20px" }}>
      <b style={{ fontSize: "15px", color: "#0F172A" }}>
        <i className="fa fa-wallet" style={{ marginRight: "8px", color: "#2563EB" }}></i>
        Can I Afford This Car?
      </b>
      <p style={{ fontSize: "13px", color: "#64748B", marginTop: "4px", marginBottom: "16px" }}>
        Enter your monthly budget to see if this car fits
      </p>

      {/* Input row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "20px" }}>
        <div>
          <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748B", display: "block", marginBottom: "4px" }}>
            Monthly Budget (£)
          </label>
          <input
            type="number"
            placeholder="e.g. 500"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              fontSize: "14px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748B", display: "block", marginBottom: "4px" }}>
            Deposit (£)
          </label>
          <input
            type="number"
            placeholder="e.g. 2000"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              fontSize: "14px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: "12px", fontWeight: 600, color: "#64748B", display: "block", marginBottom: "4px" }}>
            Finance Term
          </label>
          <select
            value={financeMonths}
            onChange={(e) => setFinanceMonths(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              fontSize: "14px",
              outline: "none",
              boxSizing: "border-box",
              background: "white",
            }}
          >
            <option value="24">24 months</option>
            <option value="36">36 months</option>
            <option value="48">48 months</option>
            <option value="60">60 months</option>
          </select>
        </div>
      </div>

      {/* Cost breakdown */}
      <div style={{ marginBottom: "16px" }}>
        {costs.map((cost) => (
          <div key={cost.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #F1F5F9" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div style={{
                width: "28px", height: "28px", borderRadius: "6px",
                background: `${cost.color}12`, display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <i className={`fa ${cost.icon}`} style={{ fontSize: "12px", color: cost.color }}></i>
              </div>
              <span style={{ fontSize: "13px", color: "#334155" }}>{cost.label}</span>
            </div>
            <span style={{ fontSize: "14px", fontWeight: 600, color: "#0F172A", fontFamily: "monospace" }}>
              £{cost.amount}/mo
            </span>
          </div>
        ))}

        {/* Total */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "2px solid #E2E8F0", marginTop: "4px" }}>
          <span style={{ fontSize: "14px", fontWeight: 700, color: "#0F172A" }}>Total Monthly Cost</span>
          <span style={{ fontSize: "18px", fontWeight: 700, color: "#0F172A", fontFamily: "monospace" }}>
            £{totalMonthly.toLocaleString()}/mo
          </span>
        </div>
      </div>

      {/* Budget bar */}
      {budget > 0 && (
        <div style={{
          padding: "16px",
          background: canAfford ? "#F0FDF4" : "#FEF2F2",
          border: `1px solid ${canAfford ? "#BBF7D0" : "#FECACA"}`,
          borderRadius: "10px",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "14px", fontWeight: 600, color: canAfford ? "#166534" : "#991B1B" }}>
              {canAfford
                ? `✓ Within budget — £${remaining.toLocaleString()} spare per month`
                : `✗ Over budget by £${Math.abs(remaining).toLocaleString()} per month`
              }
            </span>
          </div>
          <div style={{ background: canAfford ? "#DCFCE7" : "#FEE2E2", borderRadius: "6px", height: "10px", overflow: "hidden" }}>
            <div style={{
              width: `${Math.min(budgetUsedPct, 100)}%`,
              background: canAfford
                ? (budgetUsedPct > 80 ? "#F59E0B" : "#22C55E")
                : "#EF4444",
              height: "100%",
              borderRadius: "6px",
              transition: "width 0.4s ease",
            }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#64748B", marginTop: "4px" }}>
            <span>£0</span>
            <span>{Math.round(budgetUsedPct)}% of budget used</span>
            <span>£{budget.toLocaleString()}</span>
          </div>
        </div>
      )}

      <p style={{ fontSize: "11px", color: "#94A3B8", marginTop: "10px", lineHeight: 1.4 }}>
        * Finance based on representative 7.9% APR. Actual rates depend on credit score. Running costs are estimates.
      </p>
    </div>
  )
}
