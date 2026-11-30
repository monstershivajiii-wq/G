import { useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Moon, Sun, Trash2, X } from 'lucide-react';
import { formatBytes, StoredPdfDoc, SUBJECTS } from '../utils/pdfStorage';

interface PdfReaderModalProps {
  document: StoredPdfDoc;
  onClose: () => void;
  onDelete: (doc: StoredPdfDoc) => void;
}

export function PdfReaderModal({ document, onClose, onDelete }: PdfReaderModalProps) {
  const [darkPaper, setDarkPaper] = useState(false);

  const blobUrl = useMemo(() => URL.createObjectURL(document.blob), [document.blob]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const subject = SUBJECTS.find((s) => s.id === document.subjectId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${document.title}`}
    >
      <div className="flex h-full w-full max-w-5xl flex-col overflow-hidden bg-white sm:h-[90vh] sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
              {document.title}
            </h2>
            <p className="truncate text-xs text-slate-500 font-mono tabular-nums">
              {subject?.title} · {document.pageCount} pg · {formatBytes(document.sizeBytes)}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkPaper((v) => !v)}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-slate-900"
              title={darkPaper ? 'Switch to light paper' : 'Switch to dark paper'}
            >
              {darkPaper ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <a
              href={blobUrl}
              download={document.fileName}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </a>

            <button
              type="button"
              onClick={() => onDelete(document)}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-600"
              title="Delete PDF"
            >
              <Trash2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-slate-900"
              aria-label="Close reader"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          className={`flex-1 overflow-auto transition-colors ${
            darkPaper ? 'bg-slate-950' : 'bg-slate-100'
          }`}
        >
          {document.previewSections ? (
            <div className="mx-auto max-w-3xl p-4 sm:p-8">
              <div
                className={`rounded-xl border p-6 sm:p-10 shadow-sm transition-colors ${
                  darkPaper
                    ? 'border-slate-800 bg-slate-900 text-slate-100'
                    : 'border-slate-200 bg-white text-slate-900'
                }`}
              >
                <p
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: subject?.accentColor }}
                >
                  {subject?.code} · {subject?.title}
                </p>
                <h3 className="mt-2 text-2xl font-bold">{document.title}</h3>
                <div
                  className={`my-5 h-px ${
                    darkPaper ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                />
                <div className="space-y-6">
                  {document.previewSections.map((section) => (
                    <section key={section.heading}>
                      <h4 className="text-base font-semibold">{section.heading}</h4>
                      <ul
                        className={`mt-2 space-y-2 text-sm leading-relaxed ${
                          darkPaper ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {section.lines.map((line) => (
                          <li key={line} className="flex gap-2.5">
                            <span aria-hidden="true" className="text-slate-400">
                              •
                            </span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
                <div
                  className={`mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs ${
                    darkPaper
                      ? 'border-slate-800 text-slate-400'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  <span>Saved locally · {document.fileName}</span>
                  <a
                    href={blobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium underline underline-offset-4 hover:opacity-80"
                  >
                    Open raw PDF <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col">
              <iframe
                src={blobUrl}
                title={document.title}
                className={`h-full w-full flex-1 border-0 ${
                  darkPaper ? 'invert hue-rotate-180' : ''
                }`}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
