"use client"
export function Footer() {
  return (
    <footer style={{ background: "#0F172A", padding: "48px 24px 24px" }}>
      <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "32px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
            <i className="fa fa-car" style={{ color: "#60A5FA", fontSize: "18px" }}></i>
            <span style={{ color: "white", fontWeight: 700, fontSize: "16px" }}>CarValue UK</span>
          </div>
          <p style={{ color: "#64748B", fontSize: "14px", lineHeight: 1.6, margin: 0 }}>
            A BSc final year project to help UK buyers check if used car prices are fair.
          </p>
        </div>

        <div>
          <p style={{ color: "#94A3B8", fontWeight: 600, fontSize: "13px", letterSpacing: "0.5px", marginBottom: "12px" }}>LINKS</p>
          {[
            { href: "#valuator", label: "Valuator" },
            { href: "#how-it-works", label: "How It Works" },
            { href: "#trust", label: "About" },
          ].map((link) => (
            <a key={link.href} href={link.href} style={{
              display: "block",
              color: "#64748B",
              textDecoration: "none",
              fontSize: "14px",
              padding: "4px 0",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = "#E2E8F0"}
            onMouseLeave={(e) => e.currentTarget.style.color = "#64748B"}
            >{link.label}</a>
          ))}
        </div>

        <div>
          <p style={{ color: "#94A3B8", fontWeight: 600, fontSize: "13px", letterSpacing: "0.5px", marginBottom: "12px" }}>NOTE</p>
          <p style={{ color: "#64748B", fontSize: "14px", lineHeight: 1.6, margin: 0 }}>
            Estimates are based on market data analysis.
            Use as a guide only — always inspect vehicles in person.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: "1000px", margin: "32px auto 0", borderTop: "1px solid #1E293B", paddingTop: "16px", textAlign: "center" }}>
        <p style={{ color: "#475569", fontSize: "12px", margin: 0 }}>
          © {new Date().getFullYear()} CarValue UK — BSc Final Year Project
        </p>
      </div>
    </footer>
  )
}
