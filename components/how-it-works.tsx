"use client"
export function HowItWorks() {
  const steps = [
    { icon: "fa-clipboard-list", step: "1", title: "Enter Details", desc: "Fill in make, model, year, mileage, and other details about the car.", color: "#2563EB" },
    { icon: "fa-calculator", step: "2", title: "Get a Valuation", desc: "The system compares your car to similar listings and gives a price estimate.", color: "#7C3AED" },
    { icon: "fa-triangle-exclamation", step: "3", title: "Spot Red Flags", desc: "Automatically checks for suspicious pricing, mileage, and warning signs.", color: "#F59E0B" },
    { icon: "fa-sterling-sign", step: "4", title: "See Real Costs", desc: "Insurance, tax, fuel, maintenance — see what it will actually cost to run.", color: "#10B981" },
  ]

  return (
    <section id="how-it-works" style={{ padding: "80px 24px", background: "#FAFBFC" }}>
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <h2 style={{ textAlign: "center", fontSize: "28px", fontWeight: 700, color: "#0F172A", marginBottom: "8px", letterSpacing: "-0.5px" }}>
          How It Works
        </h2>
        <p style={{ textAlign: "center", color: "#64748B", marginBottom: "48px", fontSize: "15px" }}>
          Four simple steps to check any used car
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "24px" }}>
          {steps.map((s) => (
            <div key={s.step} style={{
              background: "white",
              borderRadius: "12px",
              padding: "28px 20px",
              textAlign: "center",
              border: "1px solid #E2E8F0",
              transition: "box-shadow 0.2s, transform 0.2s",
              cursor: "default",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.06)"; e.currentTarget.style.transform = "translateY(-2px)" }}
            onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.transform = "translateY(0)" }}
            >
              <div style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: `${s.color}12`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}>
                <i className={`fa ${s.icon}`} style={{ fontSize: "20px", color: s.color }}></i>
              </div>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#94A3B8", letterSpacing: "1px", marginBottom: "6px" }}>STEP {s.step}</div>
              <h3 style={{ fontWeight: 600, fontSize: "16px", color: "#0F172A", marginBottom: "8px" }}>{s.title}</h3>
              <p style={{ fontSize: "14px", color: "#64748B", lineHeight: 1.5, margin: 0 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
