import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "sonner"
import "./globals.css"

const _inter = Inter({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "CarValue UK — Used Car Price Checker",
  description:
    "Check if a used car is fairly priced. Get a valuation, spot red flags, and see the real cost of ownership.",
  keywords: [
    "used car valuation",
    "UK car price checker",
    "car price prediction",
    "used car price",
    "CarValue UK",
  ],
  generator: "Next.js",
}

export const viewport: Viewport = {
  themeColor: "#282A35",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        {/* W3.CSS Framework - from https://www.w3schools.com/w3css/ */}
        <link rel="stylesheet" href="https://www.w3schools.com/w3css/4/w3.css" />
        {/* Font Awesome icons - from https://www.w3schools.com/icons/ */}
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
      </head>
      <body className={`font-sans antialiased`}>
        {children}
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            style: {
              borderRadius: "4px",
            },
          }}
        />
        <Analytics />
      </body>
    </html>
  )
}
