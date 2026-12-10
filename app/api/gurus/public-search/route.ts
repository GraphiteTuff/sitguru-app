import { GET as publicSearchGet } from "@/lib/gurus/public-search-server";
import type { NextRequest } from "next/server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export async function GET(request: NextRequest) {
  return publicSearchGet(request);
}
