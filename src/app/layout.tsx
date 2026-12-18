import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={
 title:"Syn — Developer Tools",
 description:"One workspace for API keys, tokens, model discovery, API inspection and developer integrations.",
 applicationName:"Syn",
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en"><body>{children}</body></html>;
}
