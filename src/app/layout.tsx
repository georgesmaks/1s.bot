import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import "./syn-ai-launcher-refinement.css";
import SynChrome from "@/components/SynChrome";
import FirebasePerformance from "@/components/FirebasePerformance";
import AskSyn from "@/components/AskSyn";
import { AssistantContextProvider } from "@/lib/assistant-context";
import { CredentialSessionProvider } from "@/lib/credential-session";

export const metadata: Metadata = {
  title: "Syn — API Check",
  description: "A free, independent API key and token checker. Identify a provider, verify real access, discover available models and run a controlled test in one workspace.",
  metadataBase: new URL("https://1s.bot.cd"),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Syn — API Check",
    description: "Identify API keys, verify provider access and explore available models with Syn.",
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
