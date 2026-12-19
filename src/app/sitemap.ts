import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
 const base="https://1s.bot.cd";
 return ["/","/about","/docs","/faq","/privacy","/developers","/developers/api-inspector","/providers","/playground","/status"].map(path=>({url:base+path,lastModified:new Date(),changeFrequency:path==="/"?"weekly":"monthly",priority:path==="/"?1:0.6}));
}