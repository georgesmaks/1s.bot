import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import SynChrome from "@/components/SynChrome";
import FirebasePerformance from "@/components/FirebasePerformance";

export const metadata: Metadata = {
  title: "SYN / 1s",
  description: "A personal, non-commercial website. One step. One second. Paste a key. Know if it works. Nothing is kept.",
  applicationName: "Syn",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SynChrome />
        <FirebasePerformance />
        <div className="syn-route-frame">{children}</div>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
