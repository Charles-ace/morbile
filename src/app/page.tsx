import { Checks } from "@/components/landing/Checks";
import { ClosingCta } from "@/components/landing/ClosingCta";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Proof } from "@/components/landing/Proof";
import { ReleaseGate } from "@/components/landing/ReleaseGate";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ReleaseGate />
      <HowItWorks />
      <Checks />
      <Proof />
      <ClosingCta />
    </>
  );
}
