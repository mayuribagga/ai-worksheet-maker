import { deckPptx, pptxFileName } from "@/lib/pptx/deck-pptx";
import { loadWorksheet } from "../../load";

// Downloads a saved slideshow lesson as a PowerPoint file.
// Row-level security means people can only download their own lessons.
export async function GET(request: Request, { params }: RouteContext<"/worksheets/[id]/pptx">) {
  const { id } = await params;
  const result = await loadWorksheet(id);
  if (result.status === "not-found") {
    return new Response("Lesson not found.", { status: 404 });
  }
  if (result.status === "invalid") {
    return new Response("This lesson's saved data is damaged.", { status: 422 });
  }
  if (!result.deck) {
    // Worksheets download as PDFs.
    return Response.redirect(new URL(`/worksheets/${id}/pdf`, request.url), 303);
  }

  const file = await deckPptx(result.deck, result.meta);
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="${pptxFileName(result.meta)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
