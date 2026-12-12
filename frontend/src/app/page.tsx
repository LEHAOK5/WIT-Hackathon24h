import { LandingHeader } from "@/components/landing/LandingHeader";
import { HeroSection } from "@/components/landing/HeroSection";
import { ShowcaseMarqueeSection } from "@/components/landing/ShowcaseMarqueeSection";
import { PillarsSection } from "@/components/landing/PillarsSection";
import { FeaturesGridSection } from "@/components/landing/FeaturesGridSection";
import { MetricsSection } from "@/components/landing/MetricsSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { FinalCtaAndFooter } from "@/components/landing/FinalCtaAndFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--color-surface)] text-[var(--color-text-heading)] selection:bg-[var(--color-primary)] selection:text-white">
      <LandingHeader />
      <main>
        <HeroSection />
        <ShowcaseMarqueeSection />
        <PillarsSection />
        <FeaturesGridSection />
        <MetricsSection />
        <TestimonialsSection />
        <FaqSection />
      </main>
      <FinalCtaAndFooter />
    </div>
  );
}
