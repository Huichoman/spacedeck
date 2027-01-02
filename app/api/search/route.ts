import type { NextRequest } from "next/server";
import { answerSearch } from "@/lib/search/answer";
import { searchLinks } from "@/lib/search/load";

export function GET(request: NextRequest): Promise<Response> {
  return answerSearch(request.nextUrl.searchParams.get("q"), searchLinks);
}
