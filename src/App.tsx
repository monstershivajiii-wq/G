import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Calculator,
  FileText,
  FolderGit2,
  Landmark,
  Plus,
  Scale,
  Search,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { AndroidProjectModal } from './components/AndroidProjectModal';
import { PdfReaderModal } from './components/PdfReaderModal';
import { UploadModal } from './components/UploadModal';
import {
  deletePdfFromLibrary,
  estimatePdfPageCount,
  formatBytes,
  formatShortDate,
  loadLocalLibrary,
  savePdfToLibrary,
  StoredPdfDoc,
  SubjectId,
  SUBJECTS,
} from './utils/pdfStorage';

type SortMode = 'newest' | 'title' | 'size';

function SubjectGlyph({ id, color }: { id: SubjectId; color: string }) {
  const props = { className: 'h-5 w-5', style: { color } };
  switch (id) {
    case 'accounting':
      return <Landmark {...props} />;
    case 'business_law':
      return <Scale {...props} />;
    case 'business_economics':
      return <TrendingUp {...props} />;
    case 'quantitative_aptitude':
      return <Calculator {...props} />;
  }
}

export default function App() {
  const [documents, setDocuments] = useState<StoredPdfDoc[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const [readingDoc, setReadingDoc] = useState<StoredPdfDoc | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState<StoredPdfDoc | null>(null);

  useEffect(() => {
    loadLocalLibrary()
      .then((docs) => setDocuments(docs))
      .finally(() => setIsLoading(false));
  }, []);

  const subjectCounts = useMemo(() => {
    const counts: Record<SubjectId, number> = {
      accounting: 0,
      business_law: 0,
      business_economics: 0,
      quantitative_aptitude: 0,
    };
    for (const doc of documents) {
      counts[doc.subjectId] = (counts[doc.subjectId] || 0) + 1;
    }
    return counts;
  }, [documents]);

  const totalBytes = useMemo(
    () => documents.reduce((acc, doc) => acc + doc.sizeBytes, 0),
    [documents]
  );

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = documents.filter((doc) => {
      const matchesSubject = selectedSubject === 'all' || doc.subjectId === selectedSubject;
      const subjectTitle =
        SUBJECTS.find((s) => s.id === doc.subjectId)?.title.toLowerCase() ?? '';
      const matchesQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        subjectTitle.includes(q);
      return matchesSubject && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'title') return a.title.localeCompare(b.title);
      if (sortMode === 'size') return b.sizeBytes - a.sizeBytes;
      return b.addedAtMillis - a.addedAtMillis;
    });
  }, [documents, selectedSubject, searchQuery, sortMode]);

  const handleUploadPdf = async (file: File, subjectId: SubjectId, title: string) => {
    const pageCount = await estimatePdfPageCount(file);
    const newDoc: StoredPdfDoc = {
      id: crypto.randomUUID(),
      title,
      fileName: file.name,
      subjectId,
      sizeBytes: file.size,
      pageCount,
      addedAtMillis: Date.now(),
      blob: file,
    };
    await savePdfToLibrary(newDoc);
    setDocuments((prev) => [newDoc, ...prev]);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteDoc) return;
    const targetId = confirmDeleteDoc.id;
    await deletePdfFromLibrary(targetId);
    setDocuments((prev) => prev.filter((d) => d.id !== targetId));
    if (readingDoc?.id === targetId) {
      setReadingDoc(null);
    }
    setConfirmDeleteDoc(null);
  };

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === 'newest' ? 'title' : prev === 'title' ? 'size' : 'newest'
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 sm:pb-12">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setSelectedSubject('all');
              setSearchQuery('');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Trivan Empire
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {SUBJECTS.map((subj) => (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubject(subj.id)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                  selectedSubject === subj.id
                    ? 'text-slate-900 underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {subj.title}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Upload PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <section className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Subject PDF Library
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Organize Accounting, Business Law, Business Economics, and Quantitative Aptitude study material locally for offline reading.
            </p>
            <p className="mt-2 text-xs font-mono tabular-nums text-slate-500">
              {documents.length} PDFs saved · {formatBytes(totalBytes)} local storage · Android Kotlin + CI ready
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsProjectModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <FolderGit2 className="h-4 w-4" />
            <span>Android APK &amp; CI Files</span>
          </button>
        </section>

        <section className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {SUBJECTS.map((subj) => {
            const isSelected = selectedSubject === subj.id;
            const count = subjectCounts[subj.id];
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() =>
                  setSelectedSubject((prev) => (prev === subj.id ? 'all' : subj.id))
                }
                className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                  isSelected
                    ? 'border-slate-900 bg-white shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{ backgroundColor: subj.tintBg }}
                  >
                    <SubjectGlyph id={subj.id} color={subj.accentColor} />
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {subj.code}
                  </span>
                </div>

                <div className="mt-4">
                  <h2 className="text-base font-semibold text-slate-900">{subj.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {subj.description}
                  </p>
                  <p
                    className="mt-3 font-mono text-xs font-medium tabular-nums"
                    style={{ color: subj.accentColor }}
                  >
                    {count === 1 ? '1 PDF saved' : `${count} PDFs saved`}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        <section className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by PDF title, file name, or subject..."
                aria-label="Search PDFs"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedSubject('all')}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  selectedSubject === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                All Subjects
              </button>
              <button
                type="button"
                onClick={cycleSort}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>
                  Sort: {sortMode === 'newest' ? 'Newest' : sortMode === 'title' ? 'A–Z' : 'Size'}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-4">
            {isLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading local PDF library...
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  {searchQuery ? 'No matching PDFs found' : 'No PDFs in this view'}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {searchQuery
                    ? 'Try adjusting your search query or switching to All Subjects.'
                    : 'Upload PDF files from your device storage to read them offline.'}
                </p>
                {!searchQuery && (
                  <button
                    type="button"
                    onClick={() => setIsUploadOpen(true)}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Upload PDF</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {filteredDocs.map((doc) => {
                  const subj = SUBJECTS.find((s) => s.id === doc.subjectId)!;
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-50 sm:px-5"
                    >
                      <button
                        type="button"
                        onClick={() => setReadingDoc(doc)}
                        className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                      >
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: subj.tintBg }}
                        >
                          <FileText className="h-5 w-5" style={{ color: subj.accentColor }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                            {doc.title}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-slate-500 font-mono tabular-nums">
                            {subj.title} · {doc.pageCount} pg · {formatBytes(doc.sizeBytes)} ·{' '}
                            {formatShortDate(doc.addedAtMillis)}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setReadingDoc(doc)}
                          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDoc(doc)}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${doc.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          <button
            type="button"
            onClick={() => setSelectedSubject('all')}
            className={`flex flex-col items-center justify-center text-[10px] font-medium ${
              selectedSubject === 'all' ? 'text-slate-900' : 'text-slate-500'
            }`}
          >
            <BookOpen className="h-5 w-5" />
            <span className="mt-1">All</span>
          </button>
          {SUBJECTS.map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSelectedSubject(subj.id)}
              className={`flex flex-col items-center justify-center text-[10px] font-medium ${
                selectedSubject === subj.id ? 'text-slate-900' : 'text-slate-500'
              }`}
            >
              <SubjectGlyph
                id={subj.id}
                color={selectedSubject === subj.id ? subj.accentColor : '#64748B'}
              />
              <span className="mt-1 max-w-[64px] truncate">{subj.title.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </nav>

      {readingDoc && (
        <PdfReaderModal
          document={readingDoc}
          onClose={() => setReadingDoc(null)}
          onDelete={(doc) => setConfirmDeleteDoc(doc)}
        />
      )}

      {isUploadOpen && (
        <UploadModal
          defaultSubjectId={selectedSubject === 'all' ? 'accounting' : selectedSubject}
          onClose={() => setIsUploadOpen(false)}
          onUpload={handleUploadPdf}
        />
      )}

      {isProjectModalOpen && (
        <AndroidProjectModal onClose={() => setIsProjectModalOpen(false)} />
      )}

      {confirmDeleteDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm deletion"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-slate-900">Delete PDF?</h2>
            <p className="mt-2 text-sm text-slate-600">
              “{confirmDeleteDoc.title}” will be removed from local storage.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteDoc(null)}
                className="min-h-[40px] rounded-xl px-4 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[40px] rounded-xl bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
