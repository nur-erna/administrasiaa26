export type GradeLevel = 'Kelas 7' | 'Kelas 8' | 'Kelas 9' | 'Semua Jenjang';

export type SemesterType = 'Ganjil' | 'Genap';

export type DocCategory =
  | 'atp_silabus'
  | 'modul_ajar'
  | 'prota_promes'
  | 'kisi_kisi'
  | 'bank_soal'
  | 'jurnal_mengajar'
  | 'kokurikuler_p5'
  | 'wali_ekskul';

export type SubmissionStatus = 'pending' | 'revision' | 'approved';

export type StorageType = 'link' | 'attachment';

export type AdminRole = 'koordinator' | 'staf';

export interface CategoryMeta {
  key: DocCategory;
  label: string;
  shortLabel: string;
  description: string;
  defaultRequired: boolean;
}

export interface SemesterConfig {
  academicYear: string;
  semester: SemesterType;
  deadlineIso: string;
  announcement: string;
  requiredCategories: DocCategory[];
  updatedAtIso?: string;
  updatedByUid: string;
}

export interface TeacherRosterEntry {
  id: string;
  nig: string;
  fullName: string;
  subject: string;
  gradeLevel: GradeLevel;
  homeroomClass: string;
  active: boolean;
  updatedAtIso?: string;
  updatedByUid: string;
}

export interface TeacherProfile {
  uid: string;
  email: string;
  fullName: string;
  nig: string;
  subject: string;
  gradeLevel: GradeLevel;
  homeroomClass: string;
  role: 'guru';
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface StaffInvite {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  addedByUid: string;
  createdAtIso?: string;
}

export interface Submission {
  id: string;
  ownerUid: string;
  teacherNig: string;
  teacherName: string;
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: SemesterType;
  category: DocCategory;
  title: string;
  description: string;
  storageType: StorageType;
  externalUrl: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  hasAttachment: boolean;
  status: SubmissionStatus;
  reviewNote: string;
  reviewedByUid: string;
  reviewedByName: string;
  reviewedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface SubmissionFilePayload {
  ownerUid: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataBase64: string;
}

export interface UserSession {
  mode: 'firebase' | 'preview';
  role: 'guru' | 'admin';
  adminRole?: AdminRole;
  uid: string;
  email: string;
  fullName: string;
  nig?: string;
  subject?: string;
  gradeLevel?: GradeLevel;
  homeroomClass?: string;
}

export interface SubmissionFilters {
  query: string;
  category: DocCategory | 'all';
  status: SubmissionStatus | 'all';
  semester: SemesterType | 'all';
  subject: string;
}

export interface CategoryBreakdown {
  category: DocCategory;
  label: string;
  shortLabel: string;
  required: boolean;
  approvedTeachers: number;
  submittedTeachers: number;
  totalSubmissions: number;
  completionRate: number;
}

export interface AdminMetrics {
  totalActiveTeachers: number;
  totalSubmissions: number;
  pendingCount: number;
  revisionCount: number;
  approvedCount: number;
  completeTeachersCount: number;
  overallCompletionRate: number;
  categoryBreakdown: CategoryBreakdown[];
}

export interface TeacherMatrixRow {
  roster: TeacherRosterEntry;
  categoryStatus: Record<DocCategory, SubmissionStatus | 'missing'>;
  submittedRequired: number;
  approvedRequired: number;
  totalRequired: number;
  completionRate: number;
  lastUpdatedIso?: string;
}
