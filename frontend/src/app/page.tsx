import { TopAnnouncementBar } from "@/components/landing/TopAnnouncementBar";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { HeroSection } from "@/components/landing/HeroSection";
import { PillarsSection } from "@/components/landing/PillarsSection";
import { FeaturesGridSection } from "@/components/landing/FeaturesGridSection";
import { ShowcaseMarqueeSection } from "@/components/landing/ShowcaseMarqueeSection";
import { MetricsSection } from "@/components/landing/MetricsSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { FinalCtaAndFooter } from "@/components/landing/FinalCtaAndFooter";
import { FloatingNavAndCta } from "@/components/landing/FloatingNavAndCta";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--color-surface)] text-[var(--color-text-heading)] selection:bg-[var(--color-primary)] selection:text-white">
      <TopAnnouncementBar />
      <LandingHeader />
      <main>
        <HeroSection />
        <PillarsSection />
        <FeaturesGridSection />
        <ShowcaseMarqueeSection />
        <MetricsSection />
        <TestimonialsSection />
        <FaqSection />
      </main>
      <FinalCtaAndFooter />
      <FloatingNavAndCta />
    </div>
  );
}
