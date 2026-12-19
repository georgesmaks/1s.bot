import type { Metadata } from "next";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { FirebaseClientServices } from "@/components/firebase-client-services";

export const metadata: Metadata = {
  title: "Syn API check",
  description: "Live API diagnostics: HTTP status, availability, response metadata, latency and security signals.",
  applicationName: "Syn API check",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}<FirebaseClientServices /><SpeedInsights sampleRate={0.25} /></body>
    </html>
  );
}
