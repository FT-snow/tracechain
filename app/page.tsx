import { createHash } from "node:crypto";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Stages from "@/components/landing/Stages";
import Proof from "@/components/landing/Proof";
import AfterTrace from "@/components/landing/AfterTrace";
import Faq from "@/components/landing/Faq";
import Footer from "@/components/landing/Footer";
import { SAMPLE_TRACE } from "@/lib/data";

const digest = createHash("sha256").update(JSON.stringify(SAMPLE_TRACE)).digest("hex");

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Stages digest={digest} />
        <Proof />
        <AfterTrace />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
