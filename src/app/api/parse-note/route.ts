import { NextRequest, NextResponse } from "next/server";
import { parseMessyClinicalNoteWithNih } from "@/lib/note-parser";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const note = typeof body?.note === "string" ? body.note : "";
    if (!note.trim()) {
      return NextResponse.json({ error: "Please paste a clinic or family note." }, { status: 400 });
    }
    const parsed = await parseMessyClinicalNoteWithNih(note);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "Could not parse note." }, { status: 500 });
  }
}
