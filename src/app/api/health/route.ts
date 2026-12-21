import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){
 return NextResponse.json({status:"ok",service:"syn-api-check",timestamp:new Date().toISOString(),checks:{application:"ok"}},{headers:{"Cache-Control":"no-store"}});
}