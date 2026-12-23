import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import SynChrome from "@/components/SynChrome";
import FirebasePerformance from "@/components/FirebasePerformance";
import AskSyn from "@/components/AskSyn";
import { AssistantContextProvider } from "@/lib/assistant-context";
import { CredentialSessionProvider } from "@/lib/credential-session";

export const metadata: Metadata = {
  title: "Syn — API Check",
  description: "One signal. Clear answers. Check public API endpoints and understand the response with independent, evidence-based diagnostics.",
  metadataBase: new URL("https://1s.bot.cd"),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Syn — API Check",
    description: "One signal. Clear answers. Independent API diagnostics.",
    url: "https://1s.bot.cd",
    siteName: "Syn",
    type: "website",
  },
  applicationName: "Syn",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AssistantContextProvider>
          <CredentialSessionProvider>
            <SynChrome />
            <FirebasePerformance />
            <AskSyn />
            <div className="syn-route-frame">{children}</div>
            <Analytics />
            <SpeedInsights />
          </CredentialSessionProvider>
        </AssistantContextProvider>
      </body>
    </html>
  );
}
