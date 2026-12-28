import { ALLOWED_FILE_EXTENSIONS, CATEGORY_MAP, VALIDATION_LIMITS } from '../config/constants';
import type {
  AdminMetrics,
  CategoryBreakdown,
  DocCategory,
  GradeLevel,
  SemesterType,
  StorageType,
  Submission,
  SubmissionFilters,
  SubmissionStatus,
  TeacherMatrixRow,
  TeacherRosterEntry,
} from '../types';

export function nigToDocId(nig: string): string {
  return nig
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, VALIDATION_LIMITS.NIG_MAX);
}

export function emailToStaffKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 128);
}

export function normalizeText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .replace(/^(ustadz|ustadzah|h\.|hj\.|dr\.|drs\.)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Tautan Cloud';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateId(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeId(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function daysUntilDeadline(deadlineIso: string, now: Date = new Date()): number {
  const target = new Date(`${deadlineIso}T23:59:59`);
  if (Number.isNaN(target.getTime())) return 0;
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isValidHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > VALIDATION_LIMITS.URL_MAX) return false;
  if (!/^https?:\/\/.+/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isAllowedFileName(fileName: string): boolean {
  const lower = fileName.trim().toLowerCase();
  return ALLOWED_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function validateTeacherLoginForm(input: {
  fullName: string;
  nig: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  const nig = input.nig.trim();

  if (!name) {
    errors.fullName = 'Nama lengkap guru wajib diisi.';
  } else if (name.length < VALIDATION_LIMITS.NAME_MIN) {
    errors.fullName = `Nama minimal ${VALIDATION_LIMITS.NAME_MIN} karakter.`;
  } else if (name.length > VALIDATION_LIMITS.NAME_MAX) {
    errors.fullName = `Nama maksimal ${VALIDATION_LIMITS.NAME_MAX} karakter.`;
  }

  if (!nig) {
    errors.nig = 'Nomor Induk Guru (NIG/NIP) wajib diisi.';
  } else if (nig.length < VALIDATION_LIMITS.NIG_MIN) {
    errors.nig = `NIG minimal ${VALIDATION_LIMITS.NIG_MIN} karakter.`;
  } else if (nig.length > VALIDATION_LIMITS.NIG_MAX) {
    errors.nig = `NIG maksimal ${VALIDATION_LIMITS.NIG_MAX} karakter.`;
  } else if (!/^[a-zA-Z0-9./_\-\s]+$/.test(nig)) {
    errors.nig = 'NIG hanya boleh berisi huruf, angka, titik, garis miring, atau tanda hubung.';
  }

  return errors;
}

export function validateSubmissionInput(input: {
  title: string;
  category: DocCategory;
  subject: string;
  gradeLevel: GradeLevel;
  description: string;
  storageType: StorageType;
  externalUrl: string;
  fileName: string;
  fileSizeBytes: number;
  hasExistingAttachment?: boolean;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const description = input.description.trim();
  const externalUrl = input.externalUrl.trim();
  const subject = input.subject.trim();

  if (!title) {
    errors.title = 'Judul dokumen wajib diisi.';
  } else if (title.length < VALIDATION_LIMITS.TITLE_MIN) {
    errors.title = `Judul minimal ${VALIDATION_LIMITS.TITLE_MIN} karakter.`;
  } else if (title.length > VALIDATION_LIMITS.TITLE_MAX) {
    errors.title = `Judul maksimal ${VALIDATION_LIMITS.TITLE_MAX} karakter.`;
  }

  if (!subject || subject.length < VALIDATION_LIMITS.SUBJECT_MIN) {
    errors.subject = 'Mata pelajaran wajib dipilih.';
  }

  if (description.length > VALIDATION_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Catatan maksimal ${VALIDATION_LIMITS.DESCRIPTION_MAX} karakter.`;
  }

  if (input.storageType === 'link') {
    if (!externalUrl) {
      errors.externalUrl = 'Tautan dokumen Google Drive / OneDrive wajib diisi.';
    } else if (!isValidHttpUrl(externalUrl)) {
      errors.externalUrl = 'Gunakan URL lengkap yang diawali https:// atau http://.';
    }
  } else {
    if (!input.fileName && !input.hasExistingAttachment) {
      errors.file = 'Pilih berkas administrasi yang akan diunggah.';
    } else if (input.fileName && !isAllowedFileName(input.fileName)) {
      errors.file = `Format berkas belum didukung. Gunakan ${ALLOWED_FILE_EXTENSIONS.join(', ')}.`;
    } else if (input.fileSizeBytes > VALIDATION_LIMITS.FILE_BYTES_MAX) {
      errors.file =
        'Ukuran berkas melebihi 512 KB. Untuk file besar, silakan gunakan opsi Tautan Google Drive / OneDrive.';
    }
  }

  return errors;
}

export function validateRosterEntry(input: {
  nig: string;
  fullName: string;
  subject: string;
  homeroomClass: string;
}): Record<string, string> {
  const errors = validateTeacherLoginForm({ fullName: input.fullName, nig: input.nig });
  if (!input.subject.trim() || input.subject.trim().length < VALIDATION_LIMITS.SUBJECT_MIN) {
    errors.subject = 'Mata pelajaran wajib diisi.';
  }
  if (input.homeroomClass.trim().length > VALIDATION_LIMITS.HOMEROOM_MAX) {
    errors.homeroomClass = `Kelas maksimal ${VALIDATION_LIMITS.HOMEROOM_MAX} karakter.`;
  }
  return errors;
}

export function validateStaffInvite(input: {
  email: string;
  fullName: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = input.email.trim().toLowerCase();
  const name = input.fullName.trim();

  if (!name || name.length < VALIDATION_LIMITS.NAME_MIN) {
    errors.fullName = 'Nama staf wajib diisi.';
  } else if (name.length > VALIDATION_LIMITS.NAME_MAX) {
    errors.fullName = `Nama maksimal ${VALIDATION_LIMITS.NAME_MAX} karakter.`;
  }

  if (!email) {
    errors.email = 'Alamat email Google staf wajib diisi.';
  } else if (email.length > VALIDATION_LIMITS.EMAIL_MAX || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  return errors;
}

export function matchesRosterIdentity(
  roster: TeacherRosterEntry[],
  nig: string,
  fullName: string
): TeacherRosterEntry | undefined {
  const cleanNig = nigToDocId(nig);
  const cleanName = normalizeText(fullName);
  return roster.find(
    (entry) =>
      entry.active &&
      nigToDocId(entry.nig) === cleanNig &&
      normalizeText(entry.fullName) === cleanName
  );
}

function statusPriority(status: SubmissionStatus): number {
  if (status === 'approved') return 3;
  if (status === 'pending') return 2;
  return 1;
}

export function computeTeacherMatrix(
  roster: TeacherRosterEntry[],
  submissions: Submission[],
  requiredCategories: DocCategory[],
  semesterFilter?: SemesterType
): TeacherMatrixRow[] {
  const activeRoster = roster.filter((r) => r.active);

  return activeRoster.map((teacher) => {
    const teacherNigKey = nigToDocId(teacher.nig);
    const teacherSubs = submissions.filter((s) => {
      const sameTeacher = nigToDocId(s.teacherNig) === teacherNigKey;
      const sameSemester = !semesterFilter || s.semester === semesterFilter;
      return sameTeacher && sameSemester;
    });

    const categoryStatus = {} as Record<DocCategory, SubmissionStatus | 'missing'>;
    let submittedRequired = 0;
    let approvedRequired = 0;
    let lastUpdatedIso: string | undefined;

    for (const sub of teacherSubs) {
      if (sub.updatedAtIso && (!lastUpdatedIso || sub.updatedAtIso > lastUpdatedIso)) {
        lastUpdatedIso = sub.updatedAtIso;
      }
      const prev = categoryStatus[sub.category];
      if (!prev || prev === 'missing' || statusPriority(sub.status) > statusPriority(prev)) {
        categoryStatus[sub.category] = sub.status;
      }
    }

    for (const key of Object.keys(CATEGORY_MAP) as DocCategory[]) {
      if (!categoryStatus[key]) {
        categoryStatus[key] = 'missing';
      }
    }

    for (const reqKey of requiredCategories) {
      const st = categoryStatus[reqKey];
      if (st !== 'missing') submittedRequired += 1;
      if (st === 'approved') approvedRequired += 1;
    }

    const totalRequired = requiredCategories.length;
    const completionRate =
      totalRequired > 0 ? Math.round((submittedRequired / totalRequired) * 100) : 0;

    return {
      roster: teacher,
      categoryStatus,
      submittedRequired,
      approvedRequired,
      totalRequired,
      completionRate,
      lastUpdatedIso,
    };
  });
}

export function computeAdminMetrics(
  roster: TeacherRosterEntry[],
  submissions: Submission[],
  requiredCategories: DocCategory[],
  semesterFilter?: SemesterType
): AdminMetrics {
  const matrix = computeTeacherMatrix(roster, submissions, requiredCategories, semesterFilter);
  const scopedSubs = semesterFilter
    ? submissions.filter((s) => s.semester === semesterFilter)
    : submissions;

  const totalActiveTeachers = matrix.length;
  const totalSubmissions = scopedSubs.length;
  const pendingCount = scopedSubs.filter((s) => s.status === 'pending').length;
  const revisionCount = scopedSubs.filter((s) => s.status === 'revision').length;
  const approvedCount = scopedSubs.filter((s) => s.status === 'approved').length;
  const completeTeachersCount = matrix.filter(
    (row) => row.totalRequired > 0 && row.submittedRequired >= row.totalRequired
  ).length;

  const totalSlots = totalActiveTeachers * requiredCategories.length;
  const filledSlots = matrix.reduce((sum, row) => sum + row.submittedRequired, 0);
  const overallCompletionRate = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;

  const categoryBreakdown: CategoryBreakdown[] = (Object.keys(CATEGORY_MAP) as DocCategory[]).map(
    (key) => {
      const meta = CATEGORY_MAP[key];
      const submittedTeachers = matrix.filter((row) => row.categoryStatus[key] !== 'missing').length;
      const approvedTeachers = matrix.filter((row) => row.categoryStatus[key] === 'approved').length;
      const catSubs = scopedSubs.filter((s) => s.category === key).length;
      const completionRate =
        totalActiveTeachers > 0 ? Math.round((submittedTeachers / totalActiveTeachers) * 100) : 0;

      return {
        category: key,
        label: meta.label,
        shortLabel: meta.shortLabel,
        required: requiredCategories.includes(key),
        approvedTeachers,
        submittedTeachers,
        totalSubmissions: catSubs,
        completionRate,
      };
    }
  );

  return {
    totalActiveTeachers,
    totalSubmissions,
    pendingCount,
    revisionCount,
    approvedCount,
    completeTeachersCount,
    overallCompletionRate,
    categoryBreakdown,
  };
}

export function filterSubmissions(
  submissions: Submission[],
  filters: SubmissionFilters
): Submission[] {
  const q = normalizeText(filters.query);

  return submissions.filter((item) => {
    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.status !== 'all' && item.status !== filters.status) return false;
    if (filters.semester !== 'all' && item.semester !== filters.semester) return false;
    if (filters.subject !== 'all' && item.subject !== filters.subject) return false;

    if (q) {
      const haystack = normalizeText(
        `${item.teacherName} ${item.teacherNig} ${item.title} ${item.subject} ${item.gradeLevel} ${CATEGORY_MAP[item.category]?.label ?? ''}`
      );
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvReport(
  roster: TeacherRosterEntry[],
  submissions: Submission[],
  requiredCategories: DocCategory[],
  semester?: SemesterType
): string {
  const matrix = computeTeacherMatrix(roster, submissions, requiredCategories, semester);
  const headers = [
    'NIG',
    'Nama Guru',
    'Mata Pelajaran',
    'Jenjang',
    'Wali Kelas',
    ...requiredCategories.map((key) => CATEGORY_MAP[key].label),
    'Terkumpul',
    'Wajib',
    'Disetujui',
    'Persentase (%)',
  ];

  const statusText = (st: SubmissionStatus | 'missing'): string => {
    if (st === 'approved') return 'Disetujui';
    if (st === 'pending') return 'Menunggu';
    if (st === 'revision') return 'Revisi';
    return 'Belum';
  };

  const rows = matrix.map((row) => [
    row.roster.nig,
    row.roster.fullName,
    row.roster.subject,
    row.roster.gradeLevel,
    row.roster.homeroomClass || '-',
    ...requiredCategories.map((key) => statusText(row.categoryStatus[key])),
    row.submittedRequired,
    row.totalRequired,
    row.approvedRequired,
    row.completionRate,
  ]);

  return [headers, ...rows].map((line) => line.map(escapeCsvCell).join(',')).join('\n');
}
