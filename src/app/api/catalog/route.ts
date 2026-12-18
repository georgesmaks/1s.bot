import {NextResponse} from "next/server";
import {providers} from "@/lib/providers";
export const runtime="nodejs";
export async function GET(){
 return NextResponse.json({providers:providers.map(({id,name,description,website,docs,capabilities})=>({id,name,description,website,docs,capabilities}))},{headers:{"Cache-Control":"no-store"}});
}
