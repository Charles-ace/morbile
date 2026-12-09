import { ClosingCta } from "@/components/landing/ClosingCta";
import { EvidenceSection } from "@/components/landing/EvidenceSection";
import { Hero } from "@/components/landing/Hero";
import { InvariantsSection } from "@/components/landing/InvariantsSection";
import { MechanismSection } from "@/components/landing/MechanismSection";
import { NeighboursSection } from "@/components/landing/NeighboursSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <NeighboursSection />
      <MechanismSection />
      <InvariantsSection />
      <EvidenceSection />
      <ClosingCta />
    </>
  );
}
