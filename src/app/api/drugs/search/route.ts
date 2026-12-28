import { NextRequest, NextResponse } from "next/server";

export interface DrugSuggestion {
  name: string;
  strengths: string[];
}

/**
 * Live NIH ClinicalTables RxTerms autocomplete API (100% free, no API key required).
 * Lets users search & select any real prescription or OTC drug with real clinical strengths.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const url = `https://clinicaltables.nlm.nih.gov/api/rxterms/v3/search?terms=${encodeURIComponent(
      q
    )}&ef=STRENGTHS_AND_FORMS&maxList=7`;
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json({ suggestions: [] });
    }

    const data = await res.json();
    // Format: [totalCount, namesArray, { STRENGTHS_AND_FORMS: string[][] }, displayStrings]
    const names: string[] = Array.isArray(data?.[1]) ? data[1] : [];
    const strengthsMap: string[][] = Array.isArray(data?.[2]?.STRENGTHS_AND_FORMS)
      ? data[2].STRENGTHS_AND_FORMS
      : [];

    const suggestions: DrugSuggestion[] = names.map((name, idx) => ({
      name,
      strengths: Array.isArray(strengthsMap[idx]) ? strengthsMap[idx].slice(0, 3) : [],
    }));

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  } finally {
    clearTimeout(timer);
  }
}
