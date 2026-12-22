import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const lastik = localFont({
  src: [{ path: "../public/fonts/LastikFree.woff2", weight: "400", style: "normal" }],
  variable: "--font-lastik",
  display: "swap",
});

const geist = Geist({ variable: "--font-text", subsets: ["latin"] });

const geistMono = Geist_Mono({
  variable: "--font-technical",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TraceChain: follow a reported crypto wallet to the exchange",
  description:
    "TraceChain follows money from a reported crypto wallet, hop by hop, and names the exchange when it lands on a known exchange wallet. Built for problem statement SIH26183, Ministry of Home Affairs.",
  keywords: [
    "cryptocurrency tracing",
    "fraud wallet tracing",
    "blockchain analytics",
    "cybercrime",
    "exchange identification",
    "India",
    "MHA",
  ],
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${lastik.variable} ${geist.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-dvh bg-bg text-text-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
