"use client";

import { DownloadIcon, PrinterIcon } from "./Icons";

// The ways to take a resource away. For a worksheet, Download saves a PDF
// made on the server; for a slideshow lesson, a PowerPoint file. Print opens
// the browser's print dialog for the printable version on this page (hidden
// on screen, shown only when printing): the worksheet, or a handout of the
// slides with speaker notes.
export function WorksheetActions({ worksheetId, slides = false }: { worksheetId?: string; slides?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {worksheetId &&
        (slides ? (
          <a href={`/worksheets/${worksheetId}/pptx`} download className="btn-primary text-sm">
            <DownloadIcon className="h-4 w-4" />
            Download PowerPoint
          </a>
        ) : (
          <a href={`/worksheets/${worksheetId}/pdf`} download className="btn-primary text-sm">
            <DownloadIcon className="h-4 w-4" />
            Download PDF
          </a>
        ))}
      <button type="button" onClick={() => window.print()} className="btn-secondary text-sm">
        <PrinterIcon className="h-4 w-4" />
        {slides ? "Print handout" : "Print worksheet"}
      </button>
    </div>
  );
}
