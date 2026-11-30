export type SubjectId =
  | 'accounting'
  | 'business_law'
  | 'business_economics'
  | 'quantitative_aptitude';

export interface SubjectInfo {
  id: SubjectId;
  title: string;
  code: string;
  description: string;
  accentColor: string;
  tintBg: string;
}

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'accounting',
    title: 'Accounting',
    code: 'ACC 101',
    description: 'Financial statements, ledgers, cost accounting & auditing',
    accentColor: '#0F766E',
    tintBg: '#CCFBF1',
  },
  {
    id: 'business_law',
    title: 'Business Law',
    code: 'LAW 102',
    description: 'Contracts, corporate governance, sales & commercial statutes',
    accentColor: '#1D4ED8',
    tintBg: '#DBEAFE',
  },
  {
    id: 'business_economics',
    title: 'Business Economics',
    code: 'ECO 103',
    description: 'Microeconomics, demand analysis, market pricing & macro policy',
    accentColor: '#B45309',
    tintBg: '#FEF3C7',
  },
  {
    id: 'quantitative_aptitude',
    title: 'Quantitative Aptitude',
    code: 'QNT 104',
    description: 'Calculus, probability, time value of money & statistical methods',
    accentColor: '#6D28D9',
    tintBg: '#EDE9FE',
  },
];

export interface StoredPdfDoc {
  id: string;
  title: string;
  fileName: string;
  subjectId: SubjectId;
  sizeBytes: number;
  pageCount: number;
  addedAtMillis: number;
  blob: Blob;
  previewSections?: { heading: string; lines: string[] }[];
}

const DB_NAME = 'trivan_empire_library_db';
const DB_VERSION = 1;
const STORE_NAME = 'pdfs';
const SEED_FLAG_KEY = 'trivan_empire_seeded_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a valid, self-contained single-page PDF binary blob for starter study sheets
 * so they open cleanly in any native PDF viewer as well as the built-in reader.
 */
function buildValidPdfBlob(
  subjectTitle: string,
  subjectCode: string,
  title: string,
  sections: { heading: string; lines: string[] }[]
): Blob {
  const commands: string[] = [
    'BT',
    '/F1 10 Tf',
    '48 770 Td',
    `(${escapePdfText(`TRIVAN EMPIRE  |  ${subjectCode}  |  ${subjectTitle.toUpperCase()}`)}) Tj`,
    '/F2 18 Tf',
    '0 -26 Td',
    `(${escapePdfText(title)}) Tj`,
  ];

  for (const sec of sections) {
    commands.push('/F2 12 Tf');
    commands.push('0 -28 Td');
    commands.push(`(${escapePdfText(sec.heading)}) Tj`);
    commands.push('/F1 10 Tf');
    for (const line of sec.lines) {
      commands.push('0 -16 Td');
      commands.push(`(${escapePdfText(`- ${line}`)}) Tj`);
    }
  }
  commands.push('ET');

  const streamContent = commands.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export async function estimatePdfPageCount(blob: Blob): Promise<number> {
  try {
    const buffer = await blob.slice(0, 512 * 1024).arrayBuffer();
    const text = new TextDecoder('latin1').decode(buffer);
    const matches = text.match(/\/Type\s*\/Page\b/g);
    if (matches && matches.length > 0) return matches.length;
  } catch {
    // fallback below
  }
  return 1;
}

const STARTER_DOCS: Array<{
  id: string;
  subjectId: SubjectId;
  title: string;
  fileName: string;
  sections: { heading: string; lines: string[] }[];
}> = [
  {
    id: 'starter-acc-1',
    subjectId: 'accounting',
    title: 'Accounting Fundamentals & Trial Balance',
    fileName: 'Accounting_Fundamentals_Guide.pdf',
    sections: [
      {
        heading: '1. The Accounting Equation',
        lines: [
          'Assets = Liabilities + Owners Equity across every double-entry ledger.',
          'Debits increase Asset and Expense accounts; Credits increase Liability and Revenue.',
        ],
      },
      {
        heading: '2. Financial Statements Overview',
        lines: [
          'Income Statement measures Revenue minus Expenses over a reporting period.',
          'Balance Sheet captures Assets, Liabilities, and Equity at period end.',
        ],
      },
      {
        heading: '3. Depreciation & Inventory Methods',
        lines: [
          'Straight-Line Depreciation = (Cost - Salvage Value) / Useful Life.',
          'FIFO assigns earliest unit costs to Cost of Goods Sold.',
        ],
      },
    ],
  },
  {
    id: 'starter-law-1',
    subjectId: 'business_law',
    title: 'Contract Act & Corporate Governance',
    fileName: 'Business_Law_Essentials.pdf',
    sections: [
      {
        heading: '1. Essentials of a Valid Contract',
        lines: [
          'Offer and unqualified acceptance establish lawful consensus ad idem.',
          'Lawful consideration, capacity of parties, and free consent are mandatory.',
        ],
      },
      {
        heading: '2. Sale of Goods & Negotiable Instruments',
        lines: [
          'Conditions go to the root of the contract; warranties are collateral terms.',
          'Promissory notes, bills of exchange, and cheques carry presumption of value.',
        ],
      },
      {
        heading: '3. Company Law Principles',
        lines: [
          'Separate legal personality distinguishes the corporation from shareholders.',
          'Limited liability protects personal assets beyond unpaid share capital.',
        ],
      },
    ],
  },
  {
    id: 'starter-eco-1',
    subjectId: 'business_economics',
    title: 'Demand Elasticity & Market Structures',
    fileName: 'Business_Economics_Notes.pdf',
    sections: [
      {
        heading: '1. Law of Demand & Price Elasticity',
        lines: [
          'Price Elasticity (Ed) = Percentage Change in Quantity / Percentage Change in Price.',
          'When demand is elastic (|Ed| > 1), lower prices increase total revenue.',
        ],
      },
      {
        heading: '2. Production & Cost Curves',
        lines: [
          'Marginal Cost intersects Average Total Cost at its minimum point.',
          'Diminishing marginal returns govern short-run variable factor productivity.',
        ],
      },
      {
        heading: '3. Competitive Market Structures',
        lines: [
          'Perfect Competition sets P = MC = MR in long-run equilibrium.',
          'Oligopolies exhibit strategic interdependence and entry barriers.',
        ],
      },
    ],
  },
  {
    id: 'starter-qnt-1',
    subjectId: 'quantitative_aptitude',
    title: 'Time Value of Money & Probability',
    fileName: 'Quantitative_Aptitude_Formulas.pdf',
    sections: [
      {
        heading: '1. Compound Interest & Annuities',
        lines: [
          'Compound Amount: A = P * (1 + r / n)^(n * t).',
          'Effective Annual Rate: EAR = (1 + r / m)^m - 1.',
        ],
      },
      {
        heading: '2. Combinatorics & Bayes Theorem',
        lines: [
          'nPr = n! / (n - r)! for ordered arrangements; nCr = n! / (r! * (n - r)!).',
          'Bayes Theorem updates posterior probability P(A|B) using prior P(A).',
        ],
      },
      {
        heading: '3. Dispersion & Central Tendency',
        lines: [
          'Standard Deviation = sqrt(Sum((xi - mean)^2) / N).',
          'Coefficient of Variation = (Standard Deviation / Mean) * 100.',
        ],
      },
    ],
  },
];

export async function loadLocalLibrary(): Promise<StoredPdfDoc[]> {
  const db = await openDatabase();

  if (!localStorage.getItem(SEED_FLAG_KEY)) {
    const now = Date.now();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    STARTER_DOCS.forEach((item, idx) => {
      const subject = SUBJECTS.find((s) => s.id === item.subjectId)!;
      const blob = buildValidPdfBlob(subject.title, subject.code, item.title, item.sections);
      const doc: StoredPdfDoc = {
        id: item.id,
        title: item.title,
        fileName: item.fileName,
        subjectId: item.subjectId,
        sizeBytes: blob.size,
        pageCount: 1,
        addedAtMillis: now - idx * 60_000,
        blob,
        previewSections: item.sections,
      };
      store.put(doc);
    });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    localStorage.setItem(SEED_FLAG_KEY, '1');
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as StoredPdfDoc[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function savePdfToLibrary(doc: StoredPdfDoc): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(doc);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePdfFromLibrary(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatShortDate(millis: number): string {
  return new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(millis));
}
