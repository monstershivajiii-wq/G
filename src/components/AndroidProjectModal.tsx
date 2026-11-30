import { FolderGit2, Terminal, X } from 'lucide-react';

interface AndroidProjectModalProps {
  onClose: () => void;
}

const ANDROID_FILES = [
  'app/build.gradle.kts',
  'app/src/main/AndroidManifest.xml',
  'app/src/main/java/com/trivan/empire/MainActivity.kt',
  'app/src/main/java/com/trivan/empire/data/model/Subject.kt',
  'app/src/main/java/com/trivan/empire/data/model/PdfDocument.kt',
  'app/src/main/java/com/trivan/empire/data/repository/PdfLibraryRepository.kt',
  'app/src/main/java/com/trivan/empire/ui/viewmodel/LibraryViewModel.kt',
  'app/src/main/java/com/trivan/empire/ui/screens/HomeScreen.kt',
  'app/src/main/java/com/trivan/empire/ui/screens/SubjectDetailScreen.kt',
  'app/src/main/java/com/trivan/empire/ui/screens/PdfReaderScreen.kt',
  'app/src/main/java/com/trivan/empire/ui/TrivanEmpireApp.kt',
  '.github/workflows/android-build.yml',
];

export function AndroidProjectModal({ onClose }: AndroidProjectModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Android Studio Project & CI"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FolderGit2 className="h-5 w-5 text-slate-900" />
            <h2 className="text-lg font-semibold text-slate-900">
              Android Studio Kotlin Project & GitHub Actions
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          The repository includes the native Android Kotlin + Jetpack Compose project (`com.trivan.empire`) configured with Storage Access Framework PDF import, private local phone storage, native `PdfRenderer` reader, and GitHub Actions debug APK CI.
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Terminal className="h-4 w-4" />
            <span>Debug APK Build Output</span>
          </div>
          <pre className="mt-2 overflow-x-auto font-mono text-xs text-slate-800">
            ./gradlew assembleDebug{'\n'}
            # Output: app/build/outputs/apk/debug/app-debug.apk
          </pre>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-semibold text-slate-700">Included Native Files</h3>
          <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {ANDROID_FILES.map((filePath) => (
              <li
                key={filePath}
                className="truncate rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-700"
                title={filePath}
              >
                {filePath}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
