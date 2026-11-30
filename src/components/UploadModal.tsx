import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, UploadCloud, X } from 'lucide-react';
import { SubjectId, SUBJECTS } from '../utils/pdfStorage';

interface UploadModalProps {
  defaultSubjectId: SubjectId;
  onClose: () => void;
  onUpload: (file: File, subjectId: SubjectId, title: string) => Promise<void>;
}

export function UploadModal({ defaultSubjectId, onClose, onUpload }: UploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<SubjectId>(defaultSubjectId);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid .pdf file.');
      return;
    }
    setError(null);
    setSelectedFile(file);
    const cleaned = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
    setTitle(cleaned || 'Study Document');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Choose a PDF file from your device storage first.');
      return;
    }
    if (!title.trim()) {
      setError('Enter a document title.');
      return;
    }
    setIsSaving(true);
    try {
      await onUpload(selectedFile, subjectId, title.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save PDF locally.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Upload PDF"
    >
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-2xl sm:border sm:border-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Upload PDF to Library</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-slate-400 hover:bg-slate-100">
            <UploadCloud className="h-7 w-7 text-slate-600" />
            <span className="mt-2 text-sm font-medium text-slate-900">
              {selectedFile ? selectedFile.name : 'Choose PDF from storage'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Saved locally for offline reading
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div>
            <label htmlFor="pdf-title-input" className="block text-xs font-medium text-slate-700">
              Document Title
            </label>
            <input
              id="pdf-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Balance Sheet Practice Problems"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">Subject</span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SUBJECTS.map((subj) => {
                const active = subjectId === subj.id;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSubjectId(subj.id)}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2 text-left text-sm transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{subj.title}</span>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Locally'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
