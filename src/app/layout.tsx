import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "1s.bot Syn API check",
  description: "Live API diagnostics: HTTP status, availability, response metadata, latency and security signals.",
  applicationName: "1s.bot Syn API check",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
