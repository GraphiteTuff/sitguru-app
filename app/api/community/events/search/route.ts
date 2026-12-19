import { NextRequest, NextResponse } from "next/server";
import { getLocalMemberEvents, searchNationwideEvents } from "@/lib/community/nationwide-search";
import { parseNationwideFilters } from "@/lib/community/nationwide-search-shared";
import { mobileCorsHeaders, optionsWithMobileCors } from "@/lib/supabase/request-auth";

export const dynamic="force-dynamic";
export function OPTIONS(request:NextRequest){return optionsWithMobileCors(request);}
export async function GET(request:NextRequest){
  const params=request.nextUrl.searchParams;
  const headers={...mobileCorsHeaders(request),"Cache-Control":"private, no-store"};
  try {
    if(params.get("local")==="true"){
      return NextResponse.json(await getLocalMemberEvents({zip:params.get("zip")||"",city:(params.get("city")||"").slice(0,100),state:(params.get("state")||"").slice(0,30)}),{headers});
    }
    const page=Math.min(334,Math.max(1,Math.floor(Number(params.get("page"))||1)));
    return NextResponse.json(await searchNationwideEvents(parseNationwideFilters(params),page),{headers});
  } catch(error){
    console.error("Community event search:",error);
    return NextResponse.json({error:"Event search is temporarily unavailable. Please try again."},{status:503,headers});
  }
}
