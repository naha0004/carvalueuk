"use client"

import { useState } from "react"
import Link from "next/link"

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <nav style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(15, 23, 42, 0.95)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        padding: "0 24px",
      }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: "56px" }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none", color: "white", fontWeight: 700, fontSize: "18px", letterSpacing: "-0.3px" }}>
            <i className="fa fa-car" style={{ color: "#60A5FA", fontSize: "20px" }}></i>
            CarValue UK
          </Link>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ background: "none", border: "none", color: "white", fontSize: "20px", cursor: "pointer", display: "none" }}
            className="w3-hide-large w3-hide-medium"
          >
            <i className={mobileOpen ? "fa fa-times" : "fa fa-bars"}></i>
          </button>

          {/* Desktop nav */}
          <div className="w3-hide-small" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            {[
              { href: "#valuator", label: "Valuator" },
              { href: "#how-it-works", label: "How It Works" },
              { href: "#trust", label: "About" },
            ].map((link) => (
              <a key={link.href} href={link.href} style={{
                color: "#94A3B8",
                textDecoration: "none",
                padding: "8px 14px",
                borderRadius: "6px",
                fontSize: "14px",
                fontWeight: 500,
                transition: "color 0.2s, background 0.2s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "white"; e.currentTarget.style.background = "rgba(255,255,255,0.08)" }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#94A3B8"; e.currentTarget.style.background = "none" }}
              >{link.label}</a>
            ))}
            <a href="#valuator" style={{
              background: "#2563EB",
              color: "white",
              padding: "7px 18px",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: 600,
              textDecoration: "none",
              marginLeft: "8px",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "#1D4ED8"}
            onMouseLeave={(e) => e.currentTarget.style.background = "#2563EB"}
            >Try It</a>
          </div>
        </div>
      </nav>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div style={{ background: "#0F172A", borderBottom: "1px solid rgba(255,255,255,0.08)" }} className="w3-hide-large w3-hide-medium">
          {["Valuator", "How It Works", "About"].map((label) => (
            <a key={label} href={`#${label.toLowerCase().replace(/ /g, "-")}`}
              onClick={() => setMobileOpen(false)}
              style={{ display: "block", padding: "12px 24px", color: "#94A3B8", textDecoration: "none", fontSize: "15px" }}
            >{label}</a>
          ))}
        </div>
      )}
    </>
  )
}
