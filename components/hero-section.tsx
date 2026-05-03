"use client"
export function HeroSection() {
  return (
    <section style={{
      background: "linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)",
      padding: "100px 24px 80px",
      textAlign: "center",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Subtle gradient orb */}
      <div style={{
        position: "absolute",
        top: "-40%",
        left: "50%",
        transform: "translateX(-50%)",
        width: "600px",
        height: "600px",
        background: "radial-gradient(circle, rgba(37,99,235,0.15) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          background: "rgba(37,99,235,0.12)",
          border: "1px solid rgba(37,99,235,0.25)",
          borderRadius: "20px",
          padding: "6px 16px",
          marginBottom: "24px",
          fontSize: "13px",
          color: "#60A5FA",
          fontWeight: 500,
        }}>
          <i className="fa fa-chart-line" style={{ fontSize: "12px" }}></i>
          Free UK Used Car Price Checker
        </div>

        <h1 style={{
          fontSize: "clamp(36px, 6vw, 56px)",
          color: "white",
          fontWeight: 800,
          letterSpacing: "-1.5px",
          lineHeight: 1.1,
          margin: "0 auto 16px",
        }}>
          Know What Your
          <br />
          <span style={{ color: "#60A5FA" }}>Car Is Worth</span>
        </h1>

        <p style={{
          fontSize: "17px",
          color: "#94A3B8",
          maxWidth: "480px",
          margin: "0 auto 32px",
          lineHeight: 1.6,
        }}>
          Enter your car details and get an estimated fair market value
          based on real UK listing data.
        </p>

        <a
          href="#valuator"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "#2563EB",
            color: "white",
            padding: "14px 32px",
            borderRadius: "10px",
            fontSize: "16px",
            fontWeight: 600,
            textDecoration: "none",
            boxShadow: "0 4px 14px rgba(37,99,235,0.35)",
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 6px 20px rgba(37,99,235,0.45)" }}
          onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 4px 14px rgba(37,99,235,0.35)" }}
        >
          <i className="fa fa-search" style={{ fontSize: "14px" }}></i>
          Check a Car
        </a>

        {/* Stats row */}
        <div style={{
          display: "flex",
          justifyContent: "center",
          gap: "48px",
          marginTop: "48px",
          flexWrap: "wrap",
        }}>
          {[
            { value: "13,000+", label: "Listings Analysed" },
            { value: "28", label: "UK Brands" },
            { value: "Free", label: "No Sign-Up" },
          ].map((stat) => (
            <div key={stat.label}>
              <div style={{ fontSize: "24px", fontWeight: 700, color: "white" }}>{stat.value}</div>
              <div style={{ fontSize: "13px", color: "#64748B", marginTop: "2px" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
