import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={
 title:"SYN / 1s",
 description:"A personal, non-commercial website. One step. One second. Paste a key. Know if it works. Nothing is kept.",
 applicationName:"Syn",
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en"><body>{children}</body></html>;
}
