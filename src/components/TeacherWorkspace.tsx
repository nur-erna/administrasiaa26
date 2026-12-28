import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CATEGORY_MAP,
  DESK_BANNER_IMAGE,
  DOC_CATEGORIES,
  GRADE_LEVELS,
  STATUS_LABELS,
  SUBJECT_OPTIONS,
} from '../config/constants';
import type {
  DocCategory,
  GradeLevel,
  SemesterConfig,
  Submission,
  SubmissionStatus,
  UserSession,
} from '../types';
import {
  daysUntilDeadline,
  formatDateId,
  formatFileSize,
  validateTeacherLoginForm,
} from '../utils/curriculum';

interface TeacherWorkspaceProps {
  activeTab: string;
  session: UserSession;
  config: SemesterConfig;
  submissions: Submission[];
  loading: boolean;
  onOpenUpload: (defaultCategory?: DocCategory) => void;
  onEditSubmission: (sub: Submission) => void;
  onDeleteSubmission: (sub: Submission) => void;
  onDownloadAttachment: (sub: Submission) => Promise<void>;
  onUpdateProfile: (payload: {
    fullName: string;
    nig: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
  }) => Promise<void>;
}

export function TeacherWorkspace({
  activeTab,
  session,
  config,
  submissions,
  loading,
  onOpenUpload,
  onEditSubmission,
  onDeleteSubmission,
  onDownloadAttachment,
  onUpdateProfile,
}: TeacherWorkspaceProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus | 'all'>('all');

  // Form profil guru
  const [profileName, setProfileName] = useState(session.fullName);
  const [profileNig, setProfileNig] = useState(session.nig || '');
  const [profileSubject, setProfileSubject] = useState(session.subject || SUBJECT_OPTIONS[5]);
  const [profileGrade, setProfileGrade] = useState<GradeLevel>(session.gradeLevel || 'Kelas 8');
  const [profileHomeroom, setProfileHomeroom] = useState(session.homeroomClass || '');
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileSaved, setProfileSaved] = useState(false);

  const semesterSubs = useMemo(
    () => submissions.filter((s) => s.semester === config.semester),
    [submissions, config.semester]
  );

  const categoryStatusMap = useMemo(() => {
    const map = new Map<DocCategory, Submission>();
    for (const sub of semesterSubs) {
      const prev = map.get(sub.category);
      const rank = (s: SubmissionStatus) => (s === 'approved' ? 3 : s === 'pending' ? 2 : 1);
      if (!prev || rank(sub.status) > rank(prev.status)) {
        map.set(sub.category, sub);
      }
    }
    return map;
  }, [semesterSubs]);

  const stats = useMemo(() => {
    const requiredTotal = config.requiredCategories.length;
    const submittedRequired = config.requiredCategories.filter((c) => categoryStatusMap.has(c)).length;
    const approvedCount = semesterSubs.filter((s) => s.status === 'approved').length;
    const pendingCount = semesterSubs.filter((s) => s.status === 'pending').length;
    const revisionCount = semesterSubs.filter((s) => s.status === 'revision').length;
    const pct = requiredTotal > 0 ? Math.round((submittedRequired / requiredTotal) * 100) : 0;
    return { requiredTotal, submittedRequired, approvedCount, pendingCount, revisionCount, pct };
  }, [config.requiredCategories, categoryStatusMap, semesterSubs]);

  const daysLeft = daysUntilDeadline(config.deadlineIso);

  const filteredDocs = useMemo(() => {
    if (statusFilter === 'all') return submissions;
    return submissions.filter((s) => s.status === statusFilter);
  }, [submissions, statusFilter]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTeacherLoginForm({ fullName: profileName, nig: profileNig });
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;
    await onUpdateProfile({
      fullName: profileName.trim(),
      nig: profileNig.trim().toUpperCase(),
      subject: profileSubject,
      gradeLevel: profileGrade,
      homeroomClass: profileHomeroom.trim(),
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 3000);
  };

  if (activeTab === 'profil') {
    return (
      <div className="max-w-2xl">
        <div className="mb-6">
          <h1 className="font-display-serif text-2xl font-semibold text-[#14231D]">
            Profil Guru
          </h1>
          <p className="mt-1 text-sm text-[#495952]">
            Pastikan Nama Lengkap dan NIG sesuai direktori kepegawaian SMP Islam Al Azhar 26.
          </p>
        </div>

        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-xl border border-[#DCE2DE] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="prof-name" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Nama Lengkap & Gelar
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D]"
              />
              {profileErrors.fullName && (
                <p className="mt-1 text-xs text-[#A8421B]">{profileErrors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="prof-nig" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Nomor Induk Guru (NIG / NIP)
              </label>
              <input
                id="prof-nig"
                type="text"
                value={profileNig}
                onChange={(e) => setProfileNig(e.target.value)}
                className="font-data w-full rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D]"
              />
              {profileErrors.nig && (
                <p className="mt-1 text-xs text-[#A8421B]">{profileErrors.nig}</p>
              )}
            </div>

            <div>
              <label htmlFor="prof-email" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Email Akun Terhubung
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={session.email}
                className="w-full rounded-lg border border-[#DCE2DE] bg-[#F6F8F7] px-3.5 py-2.5 text-sm text-[#66756F]"
              />
            </div>

            <div>
              <label htmlFor="prof-subject" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Mata Pelajaran Utama
              </label>
              <select
                id="prof-subject"
                value={profileSubject}
                onChange={(e) => setProfileSubject(e.target.value)}
                className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2.5 text-sm text-[#14231D]"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-grade" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Jenjang Kelas
              </label>
              <select
                id="prof-grade"
                value={profileGrade}
                onChange={(e) => setProfileGrade(e.target.value as GradeLevel)}
                className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2.5 text-sm text-[#14231D]"
              >
                {GRADE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="prof-homeroom" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Wali Kelas (Opsional)
              </label>
              <input
                id="prof-homeroom"
                type="text"
                placeholder="Contoh: 8A"
                value={profileHomeroom}
                onChange={(e) => setProfileHomeroom(e.target.value)}
                className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#DCE2DE] pt-4">
            <span className="text-xs font-medium text-[#136A42]">
              {profileSaved ? 'Profil berhasil diperbarui.' : ''}
            </span>
            <button
              type="submit"
              className="rounded-lg bg-[#0E5A3E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A4630]"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (activeTab === 'dokumen') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display-serif text-2xl font-semibold text-[#14231D]">
              Arsip Dokumen Saya
            </h1>
            <p className="mt-1 text-sm text-[#495952]">
              Dokumen yang telah disetujui dikunci otomatis. Dokumen berstatus menunggu atau perlu
              revisi dapat diperbarui kapan saja.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenUpload()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0E5A3E] px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#0A4630]"
          >
            <Plus className="h-4 w-4" />
            Unggah Dokumen
          </button>
        </div>

        {/* Filter Status */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] p-1 w-fit">
          {(['all', 'pending', 'revision', 'approved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-white text-[#14231D] shadow-xs'
                  : 'text-[#495952] hover:text-[#14231D]'
              }`}
            >
              {st === 'all' ? 'Semua' : STATUS_LABELS[st].label}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DCE2DE] bg-white">
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-12 animate-pulse rounded-lg bg-[#EEF2F0]" />
              ))}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <FileText className="mx-auto h-8 w-8 text-[#96A39D]" />
              <h2 className="mt-3 text-sm font-semibold text-[#14231D]">Belum ada dokumen</h2>
              <p className="mt-1 text-sm text-[#66756F]">
                Unggah perangkat administrasi pertama Anda untuk mulai mengisi arsip kurikulum.
              </p>
              <button
                type="button"
                onClick={() => onOpenUpload()}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0E5A3E] px-4 py-2 text-sm font-medium text-white hover:bg-[#0A4630]"
              >
                <Upload className="h-4 w-4" />
                Unggah Administrasi
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[#DCE2DE] bg-[#F9FBFA] text-xs font-medium text-[#66756F]">
                  <tr>
                    <th className="px-5 py-3">Dokumen & Kategori</th>
                    <th className="px-4 py-3">Periode</th>
                    <th className="px-4 py-3">Sumber</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Diperbarui</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEEEC]">
                  {filteredDocs.map((sub) => {
                    const locked = sub.status === 'approved';
                    return (
                      <tr key={sub.id} className="hover:bg-[#F9FBFA]">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-[#14231D]">{sub.title}</div>
                          <div className="mt-0.5 text-xs text-[#66756F]">
                            {CATEGORY_MAP[sub.category]?.label} · {sub.subject} · {sub.gradeLevel}
                          </div>
                          {sub.reviewNote && (
                            <div
                              className={`mt-1 text-xs ${
                                sub.status === 'revision' ? 'text-[#A8421B]' : 'text-[#495952]'
                              }`}
                            >
                              Catatan: {sub.reviewNote}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#495952] whitespace-nowrap">
                          {sub.semester} {sub.academicYear}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#495952] whitespace-nowrap">
                          {sub.storageType === 'link' ? (
                            <a
                              href={sub.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#0E5A3E] hover:underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Tautan Cloud
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void onDownloadAttachment(sub)}
                              className="inline-flex items-center gap-1 font-medium text-[#0E5A3E] hover:underline"
                            >
                              <Download className="h-3.5 w-3.5" />
                              {formatFileSize(sub.fileSizeBytes)}
                            </button>
                          )}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-xs font-medium whitespace-nowrap ${
                            STATUS_LABELS[sub.status].colorClass
                          }`}
                        >
                          {STATUS_LABELS[sub.status].label}
                        </td>
                        <td className="font-data px-4 py-3.5 text-xs text-[#66756F] whitespace-nowrap">
                          {formatDateId(sub.updatedAtIso)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {locked ? (
                            <span className="inline-flex items-center gap-1 text-xs text-[#66756F]">
                              <Lock className="h-3.5 w-3.5" />
                              Terkunci
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditSubmission(sub)}
                                aria-label={`Edit ${sub.title}`}
                                className="rounded-lg p-1.5 text-[#495952] hover:bg-[#EEF2F0] hover:text-[#14231D]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSubmission(sub)}
                                aria-label={`Hapus ${sub.title}`}
                                className="rounded-lg p-1.5 text-[#495952] hover:bg-[#FDF5F2] hover:text-[#A8421B]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Default: Ringkasan Guru
  return (
    <div className="space-y-8">
      {/* Banner Sambutan */}
      <section className="relative overflow-hidden rounded-xl border border-[#DCE2DE] bg-[#123326]">
        {!bannerFailed ? (
          <img
            src={DESK_BANNER_IMAGE}
            alt="Meja persiapan perangkat ajar yang tenang dan rapi"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E5A3E] to-[#173A2C]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B2219]/90 via-[#0E281E]/75 to-[#0E281E]/40"
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 px-6 py-8 sm:px-8 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-white/80">
              {session.subject || 'Guru Mata Pelajaran'} · {session.nig || 'NIG Terdaftar'}
            </p>
            <h1 className="font-display-serif mt-2 text-2xl font-semibold text-white sm:text-3xl">
              Assalamu’alaikum, {session.fullName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/85">
              {config.announcement ||
                `Silakan lengkapi administrasi pembelajaran Semester ${config.semester} Tahun Ajaran ${config.academicYear}.`}
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenUpload()}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#0E5A3E] whitespace-nowrap transition-colors hover:bg-[#E9F2EE]"
            >
              <Upload className="h-4 w-4" />
              Unggah Administrasi
            </button>
          </div>
        </div>
      </section>

      {/* Baris KPI Tipografis (Single Elevation, hairline dividers) */}
      <section className="grid grid-cols-2 divide-x divide-y divide-[#DCE2DE] overflow-hidden rounded-xl border border-[#DCE2DE] bg-white lg:grid-cols-4 lg:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Kelengkapan Wajib</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-data text-2xl font-semibold text-[#14231D]">{stats.pct}%</span>
            <span className="text-xs text-[#66756F]">
              <span className="font-data">{stats.submittedRequired}/{stats.requiredTotal}</span> jenis
            </span>
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Disetujui Kurikulum</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#136A42]">
            {stats.approvedCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Menunggu Review</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#8A6319]">
            {stats.pendingCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Tenggat Semester {config.semester}</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-base font-semibold text-[#14231D]">
              {formatDateId(config.deadlineIso)}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-[#66756F]">
            {daysLeft >= 0 ? (
              <>
                <span className="font-data">{daysLeft}</span> hari tersisa
              </>
            ) : (
              <>
                Lewat <span className="font-data">{Math.abs(daysLeft)}</span> hari
              </>
            )}
          </div>
        </div>
      </section>

      {/* Daftar Periksa Administrasi */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#14231D]">
              Daftar Periksa Administrasi Semester {config.semester}
            </h2>
            <p className="mt-0.5 text-xs text-[#66756F]">
              Klik “Unggah” untuk mengumpulkan perangkat baru atau “Perbarui” bila memerlukan revisi.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#DCE2DE] overflow-hidden rounded-xl border border-[#DCE2DE] bg-white">
          {DOC_CATEGORIES.map((cat) => {
            const isRequired = config.requiredCategories.includes(cat.key);
            const existing = categoryStatusMap.get(cat.key);
            const statusMeta = existing ? STATUS_LABELS[existing.status] : null;

            return (
              <div
                key={cat.key}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-semibold text-[#14231D]">{cat.label}</span>
                    <span className="text-xs text-[#66756F]">
                      · {isRequired ? 'Wajib' : 'Tambahan'}
                    </span>
                    {existing && statusMeta && (
                      <>
                        <span className="text-xs text-[#C4CEC8]" aria-hidden="true">
                          ·
                        </span>
                        <span className={`text-xs font-medium ${statusMeta.colorClass}`}>
                          {statusMeta.label}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#66756F]">
                    {existing ? `${existing.title}` : cat.description}
                  </p>
                  {existing?.status === 'revision' && existing.reviewNote && (
                    <p className="mt-1 text-xs text-[#A8421B]">
                      Catatan revisi: {existing.reviewNote}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {existing?.status === 'approved' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#136A42]">
                      <CheckCircle2 className="h-4 w-4" />
                      Lengkap & Disetujui
                    </span>
                  ) : existing ? (
                    <button
                      type="button"
                      onClick={() => onEditSubmission(existing)}
                      className="rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#14231D] whitespace-nowrap transition-colors hover:bg-[#F6F8F7]"
                    >
                      Perbarui
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenUpload(cat.key)}
                      className="rounded-lg bg-[#E9F2EE] px-3.5 py-1.5 text-xs font-semibold text-[#0E5A3E] whitespace-nowrap transition-colors hover:bg-[#0E5A3E] hover:text-white"
                    >
                      Unggah
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
