import { Header } from "@/components/header"
import { HeroSection } from "@/components/hero-section"
import { ValuatorForm } from "@/components/valuator-form"
import { HowItWorks } from "@/components/how-it-works"
import { TrustSection } from "@/components/trust-section"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <ValuatorForm />
        <HowItWorks />
        <TrustSection />
      </main>
      <Footer />
    </div>
  )
}
