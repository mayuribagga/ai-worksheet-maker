"use client";

import { DownloadIcon, PrinterIcon } from "./Icons";

// Download is made on the server (PDF, or PPTX for lessons). Print uses the
// hidden printable copy on the page.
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
