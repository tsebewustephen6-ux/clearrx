import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "ClearRx — Prescription Safety Decoder & Low-Literacy Medication Guide",
  description:
    "Zero-login clinical prescription safety decoder, interactive OTC drug-conflict graph, and caregiver-to-patient pictogram & voice schedule powered by live NIH RxNorm, OpenFDA, and a deterministic safety floor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable} ${plexMono.variable}`}>
      <body className="font-sans antialiased bg-[#F6F8FA] text-[#0F172A] selection:bg-[#EFF6FF] selection:text-[#1E40AF]">
        {children}
      </body>
    </html>
  );
}
