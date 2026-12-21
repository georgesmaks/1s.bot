import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import SynChrome from "@/components/SynChrome";
import FirebasePerformance from "@/components/FirebasePerformance";
import AskSyn from "@/components/AskSyn";
import { AssistantContextProvider } from "@/lib/assistant-context";

export const metadata: Metadata = {
  title: "SYN Check — API & AI Provider Diagnostics",
  description: "Inspect public API endpoints, validate AI provider credentials, discover models and run controlled test requests. Clear security boundaries and transparent results.",
  metadataBase: new URL("https://1s.bot.cd"),
  alternates: { canonical: "/" },
  openGraph: { title: "SYN Check", description: "API endpoint and AI provider diagnostics for developers.", url: "https://1s.bot.cd", siteName: "SYN Check", type: "website" },
  applicationName: "Syn",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AssistantContextProvider>
          <SynChrome />
          <FirebasePerformance />
          <AskSyn />
          <div className="syn-route-frame">{children}</div>
          <Analytics />
          <SpeedInsights />
        </AssistantContextProvider>
      </body>
    </html>
  );
}
