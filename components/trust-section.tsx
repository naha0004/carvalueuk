"use client"
export function TrustSection() {
  const items = [
    { icon: "fa-shield-halved", title: "Your Data is Safe", desc: "Nothing is stored — everything runs locally and the data is just for the estimate.", color: "#2563EB" },
    { icon: "fa-eye", title: "Transparent Results", desc: "See exactly which factors influenced the valuation and why.", color: "#7C3AED" },
    { icon: "fa-lock", title: "No Dealer Bias", desc: "This isn't connected to any dealerships. Just a straightforward price check tool.", color: "#10B981" },
    { icon: "fa-scale-balanced", title: "Honest Estimates", desc: "The estimates aren't perfect, but they're based on actual market data from UK listings.", color: "#F59E0B" },
  ]

  return (
    <section id="trust" style={{ padding: "80px 24px", background: "white" }}>
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <h2 style={{ textAlign: "center", fontSize: "28px", fontWeight: 700, color: "#0F172A", marginBottom: "8px", letterSpacing: "-0.5px" }}>
          About This Tool
        </h2>
        <p style={{ textAlign: "center", color: "#64748B", marginBottom: "48px", fontSize: "15px" }}>
          Transparency about how it works and what to expect
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "24px", marginBottom: "40px" }}>
          {items.map((item) => (
            <div key={item.title} style={{ textAlign: "center", padding: "8px" }}>
              <div style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: `${item.color}10`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 14px",
              }}>
                <i className={`fa ${item.icon}`} style={{ fontSize: "22px", color: item.color }}></i>
              </div>
              <h3 style={{ fontWeight: 600, fontSize: "16px", color: "#0F172A", marginBottom: "6px" }}>{item.title}</h3>
              <p style={{ fontSize: "14px", color: "#64748B", lineHeight: 1.5, margin: 0 }}>{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <div style={{
          maxWidth: "660px",
          margin: "0 auto",
          padding: "20px 24px",
          background: "#F8FAFC",
          border: "1px solid #E2E8F0",
          borderRadius: "10px",
          display: "flex",
          gap: "12px",
          alignItems: "flex-start",
        }}>
          <i className="fa fa-info-circle" style={{ color: "#2563EB", fontSize: "18px", marginTop: "2px", flexShrink: 0 }}></i>
          <div>
            <p style={{ fontWeight: 600, fontSize: "14px", color: "#0F172A", margin: "0 0 4px" }}>Disclaimer</p>
            <p style={{ fontSize: "13px", color: "#64748B", lineHeight: 1.5, margin: 0 }}>
              This tool analyses publicly available UK used car listing data to estimate prices.
              Valuations are estimates only — always inspect vehicles in person and get professional advice before buying.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
