import { ChecksMatrix } from "@/components/landing/ChecksMatrix";
import { ClosingCta } from "@/components/landing/ClosingCta";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { ProofSection } from "@/components/landing/ProofSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ProblemSection />
      <HowItWorks />
      <ChecksMatrix />
      <ProofSection />
      <ClosingCta />
    </>
  );
}
