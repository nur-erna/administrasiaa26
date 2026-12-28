import type { CategoryMeta, DocCategory, GradeLevel, SemesterConfig, SubmissionStatus } from '../types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ernaresindra31@gmail.com';

export const SCHOOL_NAME = 'SMP Islam Al Azhar 26';
export const SCHOOL_UNIT = 'Bidang Kurikulum';

// Batas validasi yang disinkronkan persis dengan firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  NIG_MIN: 3,
  NIG_MAX: 40,
  NAME_MIN: 2,
  NAME_MAX: 120,
  SUBJECT_MIN: 2,
  SUBJECT_MAX: 80,
  HOMEROOM_MAX: 40,
  TITLE_MIN: 3,
  TITLE_MAX: 160,
  DESCRIPTION_MAX: 1000,
  URL_MAX: 500,
  REVIEW_NOTE_MAX: 1000,
  FILE_NAME_MAX: 200,
  FILE_BYTES_MAX: 524288, // 512 KB untuk lampiran langsung ke Firestore terpisah
  BASE64_MAX: 720000,
  ANNOUNCEMENT_MAX: 600,
  ACADEMIC_YEAR_MAX: 20,
  EMAIL_MAX: 160,
} as const;

export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'] as const;

export const GRADE_LEVELS: GradeLevel[] = ['Kelas 7', 'Kelas 8', 'Kelas 9', 'Semua Jenjang'];

export const SUBJECT_OPTIONS: string[] = [
  'Pendidikan Agama Islam & Adab',
  'Bahasa Arab',
  'Al-Qur’an & Tahfidz',
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'Ilmu Pengetahuan Alam',
  'Ilmu Pengetahuan Sosial',
  'Bahasa Inggris',
  'Informatika',
  'PJOK',
  'Seni Budaya & Prakarya',
  'Bimbingan Konseling',
  'Bahasa Jawa',
];

export const DOC_CATEGORIES: CategoryMeta[] = [
  {
    key: 'atp_silabus',
    label: 'ATP & Silabus',
    shortLabel: 'ATP',
    description: 'Alur Tujuan Pembelajaran terintegrasi nilai adab Islami dan CP fase D.',
    defaultRequired: true,
  },
  {
    key: 'prota_promes',
    label: 'Prota & Promes',
    shortLabel: 'Prota/Promes',
    description: 'Program tahunan dan program semester beserta kalender minggu efektif.',
    defaultRequired: true,
  },
  {
    key: 'modul_ajar',
    label: 'Modul Ajar / RPP',
    shortLabel: 'Modul Ajar',
    description: 'Perangkat ajar lengkap dengan langkah pembelajaran, LKPD, dan diferensiasi.',
    defaultRequired: true,
  },
  {
    key: 'kisi_kisi',
    label: 'CP & Kisi-Kisi Asesmen',
    shortLabel: 'Kisi-Kisi',
    description: 'Pemetaan Capaian Pembelajaran dan kisi-kisi penilaian sumatif / ASTS / ASAS.',
    defaultRequired: true,
  },
  {
    key: 'bank_soal',
    label: 'Bank Soal & Rubrik',
    shortLabel: 'Bank Soal',
    description: 'Naskah soal formatif/sumatif lengkap dengan kunci jawaban dan rubrik penskoran.',
    defaultRequired: true,
  },
  {
    key: 'jurnal_mengajar',
    label: 'Jurnal Mengajar & Presensi',
    shortLabel: 'Jurnal',
    description: 'Rekap agenda harian mengajar, capaian materi, dan tindak lanjut siswa.',
    defaultRequired: true,
  },
  {
    key: 'kokurikuler_p5',
    label: 'Kokurikuler / Projek P5',
    shortLabel: 'P5',
    description: 'Modul projek penguatan profil pelajar Pancasila dan laporan fasilitator.',
    defaultRequired: false,
  },
  {
    key: 'wali_ekskul',
    label: 'Wali Kelas & Ekskul',
    shortLabel: 'Wali/Ekskul',
    description: 'Administrasi pembinaan kelas, program ekstrakurikuler, atau buku pantau siswa.',
    defaultRequired: false,
  },
];

export const CATEGORY_MAP: Record<DocCategory, CategoryMeta> = DOC_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<DocCategory, CategoryMeta>
);

export const STATUS_LABELS: Record<SubmissionStatus, { label: string; shortLabel: string; colorClass: string }> = {
  pending: {
    label: 'Menunggu Review',
    shortLabel: 'Menunggu',
    colorClass: 'text-[#8A6319]',
  },
  revision: {
    label: 'Perlu Revisi',
    shortLabel: 'Revisi',
    colorClass: 'text-[#A8421B]',
  },
  approved: {
    label: 'Disetujui',
    shortLabel: 'Disetujui',
    colorClass: 'text-[#136A42]',
  },
};

export const DEFAULT_SEMESTER_CONFIG: SemesterConfig = {
  academicYear: '2026/2027',
  semester: 'Ganjil',
  deadlineIso: '2027-01-15',
  announcement:
    'Bapak dan Ibu Guru dimohon menuntaskan unggahan enam perangkat administrasi wajib paling lambat 15 Januari 2027. Berkas berukuran lebih dari 512 KB disarankan diunggah melalui tautan Google Drive sekolah.',
  requiredCategories: [
    'atp_silabus',
    'prota_promes',
    'modul_ajar',
    'kisi_kisi',
    'bank_soal',
    'jurnal_mengajar',
  ],
  updatedByUid: 'system',
};

export const HERO_CAMPUS_IMAGE = '/src/assets/images/smpia26_building_hd_1798424753455.jpg';
export const DESK_BANNER_IMAGE = '/src/assets/images/curriculum_desk_banner_1798423112478.jpg';
export const SCHOOL_LOGO_IMAGE = '/assets/aistudio/SMP_26_Bintang_Putih_Tulisan_hitam_faabf499.png';
