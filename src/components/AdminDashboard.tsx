import React, { useMemo, useState } from 'react';
import { Download, ExternalLink, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  CATEGORY_MAP,
  DOC_CATEGORIES,
  GRADE_LEVELS,
  STATUS_LABELS,
  SUBJECT_OPTIONS,
} from '../config/constants';
import type {
  AdminRole,
  DocCategory,
  GradeLevel,
  SemesterConfig,
  SemesterType,
  StaffInvite,
  Submission,
  SubmissionStatus,
  TeacherRosterEntry,
} from '../types';
import {
  buildCsvReport,
  computeAdminMetrics,
  computeTeacherMatrix,
  filterSubmissions,
  formatDateId,
  validateRosterEntry,
  validateStaffInvite,
} from '../utils/curriculum';

interface AdminDashboardProps {
  activeTab: string;
  config: SemesterConfig;
  roster: TeacherRosterEntry[];
  staffList: StaffInvite[];
  submissions: Submission[];
  loading: boolean;
  onSelectReview: (sub: Submission) => void;
  onDownloadAttachment: (sub: Submission) => Promise<void>;
  onSaveRoster: (entry: {
    nig: string;
    fullName: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
    active: boolean;
  }) => Promise<void>;
  onDeleteRoster: (id: string) => Promise<void>;
  onSaveStaff: (entry: { email: string; fullName: string; role: AdminRole }) => Promise<void>;
  onDeleteStaff: (id: string) => Promise<void>;
  onSaveConfig: (next: Omit<SemesterConfig, 'updatedAtIso' | 'updatedByUid'>) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

export function AdminDashboard({
  activeTab,
  config,
  roster,
  staffList,
  submissions,
  loading,
  onSelectReview,
  onDownloadAttachment,
  onSaveRoster,
  onDeleteRoster,
  onSaveStaff,
  onDeleteStaff,
  onSaveConfig,
  onNavigateTab,
}: AdminDashboardProps) {
  // Filter verifikasi
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<DocCategory | 'all'>('all');
  const [semesterFilter, setSemesterFilter] = useState<SemesterType | 'all'>(config.semester);

  // Direktori Guru & Staf
  const [directoryTab, setDirectoryTab] = useState<'guru' | 'staf'>('guru');
  const [guruNig, setGuruNig] = useState('');
  const [guruName, setGuruName] = useState('');
  const [guruSubject, setGuruSubject] = useState(SUBJECT_OPTIONS[5]);
  const [guruGrade, setGuruGrade] = useState<GradeLevel>('Kelas 8');
  const [guruHomeroom, setGuruHomeroom] = useState('');
  const [guruErrors, setGuruErrors] = useState<Record<string, string>>({});

  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<AdminRole>('staf');
  const [staffErrors, setStaffErrors] = useState<Record<string, string>>({});

  // Pengaturan Semester
  const [cfgYear, setCfgYear] = useState(config.academicYear);
  const [cfgSemester, setCfgSemester] = useState<SemesterType>(config.semester);
  const [cfgDeadline, setCfgDeadline] = useState(config.deadlineIso);
  const [cfgAnnouncement, setCfgAnnouncement] = useState(config.announcement);
  const [cfgRequired, setCfgRequired] = useState<DocCategory[]>(config.requiredCategories);
  const [cfgSaved, setCfgSaved] = useState(false);

  const metrics = useMemo(
    () => computeAdminMetrics(roster, submissions, config.requiredCategories, config.semester),
    [roster, submissions, config.requiredCategories, config.semester]
  );

  const matrix = useMemo(
    () => computeTeacherMatrix(roster, submissions, config.requiredCategories, config.semester),
    [roster, submissions, config.requiredCategories, config.semester]
  );

  const filteredSubmissions = useMemo(
    () =>
      filterSubmissions(submissions, {
        query: searchQuery,
        category: categoryFilter,
        status: statusFilter,
        semester: semesterFilter,
        subject: 'all',
      }),
    [submissions, searchQuery, categoryFilter, statusFilter, semesterFilter]
  );

  const urgentQueue = useMemo(
    () =>
      submissions
        .filter((s) => s.status === 'pending' || s.status === 'revision')
        .slice(0, 5),
    [submissions]
  );

  const handleExportCsv = () => {
    const csv = buildCsvReport(roster, submissions, config.requiredCategories, config.semester);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-kurikulum-smpia26-${config.semester.toLowerCase()}-${config.academicYear.replace('/', '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleJumpToTeacher = (nig: string) => {
    setSearchQuery(nig);
    setStatusFilter('all');
    setCategoryFilter('all');
    setSemesterFilter(config.semester);
    onNavigateTab('verifikasi');
  };

  const handleAddGuru = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateRosterEntry({
      nig: guruNig,
      fullName: guruName,
      subject: guruSubject,
      homeroomClass: guruHomeroom,
    });
    setGuruErrors(errs);
    if (Object.keys(errs).length > 0) return;
    await onSaveRoster({
      nig: guruNig.trim().toUpperCase(),
      fullName: guruName.trim(),
      subject: guruSubject,
      gradeLevel: guruGrade,
      homeroomClass: guruHomeroom.trim(),
      active: true,
    });
    setGuruNig('');
    setGuruName('');
    setGuruHomeroom('');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateStaffInvite({ email: staffEmail, fullName: staffName });
    setStaffErrors(errs);
    if (Object.keys(errs).length > 0) return;
    await onSaveStaff({
      email: staffEmail.trim().toLowerCase(),
      fullName: staffName.trim(),
      role: staffRole,
    });
    setStaffName('');
    setStaffEmail('');
    setStaffRole('staf');
  };

  const toggleRequiredCategory = (key: DocCategory) => {
    setCfgRequired((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev; // minimal 1 kategori wajib
        return prev.filter((item) => item !== key);
      }
      return [...prev, key];
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({
      academicYear: cfgYear.trim() || config.academicYear,
      semester: cfgSemester,
      deadlineIso: cfgDeadline || config.deadlineIso,
      announcement: cfgAnnouncement.trim(),
      requiredCategories: cfgRequired,
    });
    setCfgSaved(true);
    window.setTimeout(() => setCfgSaved(false), 3000);
  };

  // --- Tab: Pengaturan ---
  if (activeTab === 'pengaturan') {
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="font-display-serif text-2xl font-semibold text-[#14231D]">
            Pengaturan Periode Kurikulum
          </h1>
          <p className="mt-1 text-sm text-[#495952]">
            Atur tahun ajaran aktif, tenggat pengumpulan, pengumuman guru, dan daftar dokumen wajib.
          </p>
        </div>

        <form
          onSubmit={handleSaveSettings}
          className="space-y-6 rounded-xl border border-[#DCE2DE] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="cfg-year" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Tahun Ajaran
              </label>
              <input
                id="cfg-year"
                type="text"
                value={cfgYear}
                onChange={(e) => setCfgYear(e.target.value)}
                className="font-data w-full rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D]"
              />
            </div>

            <div>
              <label htmlFor="cfg-sem" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Semester Aktif
              </label>
              <select
                id="cfg-sem"
                value={cfgSemester}
                onChange={(e) => setCfgSemester(e.target.value as SemesterType)}
                className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2.5 text-sm text-[#14231D]"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfg-deadline" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Tenggat Pengumpulan
              </label>
              <input
                id="cfg-deadline"
                type="date"
                value={cfgDeadline}
                onChange={(e) => setCfgDeadline(e.target.value)}
                className="font-data w-full rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cfg-announce" className="mb-1.5 block text-sm font-medium text-[#14231D]">
              Pengumuman untuk Portal Guru
            </label>
            <textarea
              id="cfg-announce"
              rows={3}
              value={cfgAnnouncement}
              onChange={(e) => setCfgAnnouncement(e.target.value)}
              className="w-full resize-none rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D]"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-[#14231D]">
              Kategori Administrasi Wajib
            </span>
            <div className="divide-y divide-[#EAEEEC] rounded-lg border border-[#DCE2DE]">
              {DOC_CATEGORIES.map((cat) => {
                const checked = cfgRequired.includes(cat.key);
                return (
                  <label
                    key={cat.key}
                    className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 text-sm hover:bg-[#F9FBFA]"
                  >
                    <div>
                      <div className="font-medium text-[#14231D]">{cat.label}</div>
                      <div className="text-xs text-[#66756F]">{cat.description}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRequiredCategory(cat.key)}
                      className="h-4 w-4 accent-[#0E5A3E]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#DCE2DE] pt-4">
            <span className="text-xs font-medium text-[#136A42]">
              {cfgSaved ? 'Pengaturan kurikulum berhasil disimpan.' : ''}
            </span>
            <button
              type="submit"
              className="rounded-lg bg-[#0E5A3E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A4630]"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    );
  }

  // --- Tab: Direktori Guru & Staf ---
  if (activeTab === 'direktori') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display-serif text-2xl font-semibold text-[#14231D]">
            Direktori Guru & Staf Kurikulum
          </h1>
          <p className="mt-1 text-sm text-[#495952]">
            Kelola daftar induk Nomor Induk Guru (NIG) untuk pemantauan serta izin akses staf
            bidang kurikulum.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] p-1">
          <button
            type="button"
            onClick={() => setDirectoryTab('guru')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              directoryTab === 'guru'
                ? 'bg-white text-[#14231D] shadow-xs'
                : 'text-[#495952] hover:text-[#14231D]'
            }`}
          >
            Master Guru ({roster.length})
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('staf')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              directoryTab === 'staf'
                ? 'bg-white text-[#14231D] shadow-xs'
                : 'text-[#495952] hover:text-[#14231D]'
            }`}
          >
            Staf Kurikulum ({staffList.length})
          </button>
        </div>

        {directoryTab === 'guru' ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <form
              onSubmit={handleAddGuru}
              className="space-y-4 rounded-xl border border-[#DCE2DE] bg-white p-5 xl:col-span-4 h-fit"
            >
              <h2 className="text-sm font-semibold text-[#14231D]">Tambah / Perbarui Guru</h2>
              <div>
                <label htmlFor="dir-nig" className="mb-1 block text-xs font-medium text-[#495952]">
                  Nomor Induk Guru (NIG)
                </label>
                <input
                  id="dir-nig"
                  type="text"
                  placeholder="AZ26-007"
                  value={guruNig}
                  onChange={(e) => setGuruNig(e.target.value)}
                  className="font-data w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                />
                {guruErrors.nig && <p className="mt-1 text-xs text-[#A8421B]">{guruErrors.nig}</p>}
              </div>
              <div>
                <label htmlFor="dir-name" className="mb-1 block text-xs font-medium text-[#495952]">
                  Nama Lengkap & Gelar
                </label>
                <input
                  id="dir-name"
                  type="text"
                  placeholder="Nama lengkap guru"
                  value={guruName}
                  onChange={(e) => setGuruName(e.target.value)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                />
                {guruErrors.fullName && (
                  <p className="mt-1 text-xs text-[#A8421B]">{guruErrors.fullName}</p>
                )}
              </div>
              <div>
                <label htmlFor="dir-subject" className="mb-1 block text-xs font-medium text-[#495952]">
                  Mata Pelajaran
                </label>
                <select
                  id="dir-subject"
                  value={guruSubject}
                  onChange={(e) => setGuruSubject(e.target.value)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                >
                  {SUBJECT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dir-grade" className="mb-1 block text-xs font-medium text-[#495952]">
                    Jenjang
                  </label>
                  <select
                    id="dir-grade"
                    value={guruGrade}
                    onChange={(e) => setGuruGrade(e.target.value as GradeLevel)}
                    className="w-full rounded-lg border border-[#C4CEC8] bg-white px-2.5 py-2 text-xs text-[#14231D]"
                  >
                    {GRADE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="dir-home" className="mb-1 block text-xs font-medium text-[#495952]">
                    Wali Kelas
                  </label>
                  <input
                    id="dir-home"
                    type="text"
                    placeholder="Opsional"
                    value={guruHomeroom}
                    onChange={(e) => setGuruHomeroom(e.target.value)}
                    className="w-full rounded-lg border border-[#C4CEC8] bg-white px-2.5 py-2 text-xs text-[#14231D]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E5A3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A4630]"
              >
                <Plus className="h-4 w-4" />
                Simpan ke Master Guru
              </button>
            </form>

            <div className="overflow-hidden rounded-xl border border-[#DCE2DE] bg-white xl:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#DCE2DE] bg-[#F9FBFA] text-xs font-medium text-[#66756F]">
                    <tr>
                      <th className="px-5 py-3">NIG</th>
                      <th className="px-4 py-3">Nama Guru</th>
                      <th className="px-4 py-3">Mata Pelajaran</th>
                      <th className="px-4 py-3">Jenjang / Wali</th>
                      <th className="px-5 py-3 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEEEC]">
                    {roster.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F9FBFA]">
                        <td className="font-data px-5 py-3 text-xs font-medium text-[#14231D]">
                          {item.nig}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#14231D]">{item.fullName}</td>
                        <td className="px-4 py-3 text-xs text-[#495952]">{item.subject}</td>
                        <td className="px-4 py-3 text-xs text-[#66756F]">
                          {item.gradeLevel}
                          {item.homeroomClass ? ` · ${item.homeroomClass}` : ''}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void onDeleteRoster(item.id)}
                            aria-label={`Hapus guru ${item.fullName}`}
                            className="rounded-lg p-1.5 text-[#66756F] hover:bg-[#FDF5F2] hover:text-[#A8421B]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <form
              onSubmit={handleAddStaff}
              className="space-y-4 rounded-xl border border-[#DCE2DE] bg-white p-5 xl:col-span-4 h-fit"
            >
              <h2 className="text-sm font-semibold text-[#14231D]">Undang Staf Kurikulum</h2>
              <p className="text-xs leading-relaxed text-[#66756F]">
                Email Google yang ditambahkan otomatis memperoleh akses ke dasbor pemantauan saat
                login melalui tab Admin Kurikulum.
              </p>
              <div>
                <label htmlFor="stf-name" className="mb-1 block text-xs font-medium text-[#495952]">
                  Nama Lengkap
                </label>
                <input
                  id="stf-name"
                  type="text"
                  placeholder="Nama staf kurikulum"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                />
                {staffErrors.fullName && (
                  <p className="mt-1 text-xs text-[#A8421B]">{staffErrors.fullName}</p>
                )}
              </div>
              <div>
                <label htmlFor="stf-email" className="mb-1 block text-xs font-medium text-[#495952]">
                  Email Google Staf
                </label>
                <input
                  id="stf-email"
                  type="email"
                  placeholder="staf@sekolah.sch.id"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                />
                {staffErrors.email && (
                  <p className="mt-1 text-xs text-[#A8421B]">{staffErrors.email}</p>
                )}
              </div>
              <div>
                <label htmlFor="stf-role" className="mb-1 block text-xs font-medium text-[#495952]">
                  Peran
                </label>
                <select
                  id="stf-role"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as AdminRole)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                >
                  <option value="staf">Staf Kurikulum</option>
                  <option value="koordinator">Koordinator Kurikulum</option>
                </select>
              </div>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E5A3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A4630]"
              >
                <UserPlus className="h-4 w-4" />
                Tambahkan Izin Staf
              </button>
            </form>

            <div className="overflow-hidden rounded-xl border border-[#DCE2DE] bg-white xl:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="border-b border-[#DCE2DE] bg-[#F9FBFA] text-xs font-medium text-[#66756F]">
                    <tr>
                      <th className="px-5 py-3">Nama</th>
                      <th className="px-4 py-3">Email Terdaftar</th>
                      <th className="px-4 py-3">Peran</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEEEC]">
                    {staffList.map((stf) => {
                      const isPrimary = stf.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
                      return (
                        <tr key={stf.id} className="hover:bg-[#F9FBFA]">
                          <td className="px-5 py-3 font-medium text-[#14231D]">{stf.fullName}</td>
                          <td className="font-data px-4 py-3 text-xs text-[#495952]">{stf.email}</td>
                          <td className="px-4 py-3 text-xs text-[#495952]">
                            {stf.role === 'koordinator' ? 'Koordinator' : 'Staf Kurikulum'}
                          </td>
                          <td className="px-5 py-3 text-right">
                            {isPrimary ? (
                              <span className="text-xs text-[#66756F]">Akun Utama</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void onDeleteStaff(stf.id)}
                                aria-label={`Cabut akses ${stf.email}`}
                                className="rounded-lg p-1.5 text-[#66756F] hover:bg-[#FDF5F2] hover:text-[#A8421B]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Tab: Verifikasi Dokumen ---
  if (activeTab === 'verifikasi') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display-serif text-2xl font-semibold text-[#14231D]">
              Verifikasi Dokumen Guru
            </h1>
            <p className="mt-1 text-sm text-[#495952]">
              Tinjau berkas atau tautan administrasi, lalu berikan status persetujuan atau catatan
              revisi.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#C4CEC8] bg-white px-4 py-2 text-sm font-medium text-[#14231D] whitespace-nowrap hover:bg-[#F6F8F7]"
          >
            <Download className="h-4 w-4" />
            Unduh Laporan CSV
          </button>
        </div>

        {/* Bar Pencarian & Filter */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#66756F]" />
            <input
              type="search"
              placeholder="Cari nama guru, NIG, atau judul…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari dokumen administrasi guru"
              className="w-full rounded-lg border border-[#C4CEC8] bg-white py-2 pr-3.5 pl-10 text-sm text-[#14231D] placeholder:text-[#8A9791]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] p-1">
              {(['all', 'pending', 'revision', 'approved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-[#14231D] shadow-xs'
                      : 'text-[#495952] hover:text-[#14231D]'
                  }`}
                >
                  {st === 'all' ? 'Semua' : STATUS_LABELS[st].shortLabel}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter kategori administrasi"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as DocCategory | 'all')}
              className="rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-xs text-[#14231D]"
            >
              <option value="all">Semua Kategori</option>
              {DOC_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value as SemesterType | 'all')}
              className="rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-xs text-[#14231D]"
            >
              <option value="all">Semua Semester</option>
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DCE2DE] bg-white">
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="h-12 animate-pulse rounded-lg bg-[#EEF2F0]" />
              ))}
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-semibold text-[#14231D]">
                Tidak ada dokumen yang cocok dengan filter
              </p>
              <p className="mt-1 text-xs text-[#66756F]">
                Ubah kata kunci pencarian atau pilih tab status lainnya.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-[#DCE2DE] bg-[#F9FBFA] text-xs font-medium text-[#66756F]">
                  <tr>
                    <th className="px-5 py-3">Guru & NIG</th>
                    <th className="px-4 py-3">Dokumen</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Akses</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Diperbarui</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEEEC]">
                  {filteredSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#14231D]">{sub.teacherName}</div>
                        <div className="font-data text-xs text-[#66756F]">
                          {sub.teacherNig} · {sub.subject}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="max-w-[260px] truncate font-medium text-[#14231D]">
                          {sub.title}
                        </div>
                        <div className="text-xs text-[#66756F]">
                          {sub.gradeLevel} · {sub.semester}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#495952] whitespace-nowrap">
                        {CATEGORY_MAP[sub.category]?.shortLabel}
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        {sub.storageType === 'link' ? (
                          <a
                            href={sub.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#0E5A3E] hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Link
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void onDownloadAttachment(sub)}
                            className="inline-flex items-center gap-1 font-medium text-[#0E5A3E] hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Berkas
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
                        <button
                          type="button"
                          onClick={() => onSelectReview(sub)}
                          className="rounded-lg border border-[#C4CEC8] bg-white px-3 py-1.5 text-xs font-medium text-[#14231D] hover:bg-[#E9F2EE] hover:text-[#0E5A3E]"
                        >
                          Tinjau
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Tab Default: Dashboard Pemantauan ---
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display-serif text-2xl font-semibold text-[#14231D] sm:text-3xl">
            Pemantauan Kurikulum
          </h1>
          <p className="mt-1 text-sm text-[#495952]">
            Rekap pengumpulan administrasi guru SMP Islam Al Azhar 26 · Semester {config.semester}{' '}
            {config.academicYear} · Tenggat {formatDateId(config.deadlineIso)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#C4CEC8] bg-white px-4 py-2 text-sm font-medium text-[#14231D] whitespace-nowrap hover:bg-[#F6F8F7]"
        >
          <Download className="h-4 w-4" />
          Unduh Rekap CSV
        </button>
      </div>

      {/* Baris KPI Tipografis */}
      <section className="grid grid-cols-2 divide-x divide-y divide-[#DCE2DE] overflow-hidden rounded-xl border border-[#DCE2DE] bg-white lg:grid-cols-5 lg:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Guru Terdaftar</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#14231D]">
            {metrics.totalActiveTeachers}
          </div>
          <div className="mt-0.5 text-xs text-[#66756F]">
            {metrics.completeTeachersCount} tuntas wajib
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Tingkat Kelengkapan</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#0E5A3E]">
            {metrics.overallCompletionRate}%
          </div>
          <div className="mt-0.5 text-xs text-[#66756F]">
            <span className="font-data">{metrics.totalSubmissions}</span> dokumen masuk
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Menunggu Review</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#8A6319]">
            {metrics.pendingCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#66756F]">Perlu Revisi</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#A8421B]">
            {metrics.revisionCount}
          </div>
        </div>
        <div className="col-span-2 p-5 lg:col-span-1">
          <div className="text-xs text-[#66756F]">Disetujui</div>
          <div className="font-data mt-2 text-2xl font-semibold text-[#136A42]">
            {metrics.approvedCount}
          </div>
        </div>
      </section>

      {/* Grafik Progres Kategori & Antrean Verifikasi */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#DCE2DE] bg-white p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#14231D]">
                Capaian per Kategori Administrasi
              </h2>
              <p className="mt-0.5 text-xs text-[#66756F]">
                Persentase guru aktif yang telah mengumpulkan setiap perangkat semester{' '}
                {config.semester}.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {metrics.categoryBreakdown.map((item) => (
              <div key={item.category}>
                <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-[#14231D]">{item.label}</span>
                    <span className="ml-1.5 text-xs text-[#66756F]">
                      {item.required ? '· Wajib' : '· Tambahan'}
                    </span>
                  </div>
                  <div className="shrink-0 text-xs text-[#495952]">
                    <span className="font-data">
                      {item.submittedTeachers}/{metrics.totalActiveTeachers}
                    </span>{' '}
                    guru (<span className="font-data">{item.completionRate}%</span>)
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F0]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.required ? 'bg-[#0E5A3E]' : 'bg-[#6F8D80]'
                    }`}
                    style={{ width: `${Math.min(100, item.completionRate)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-[#DCE2DE] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#DCE2DE] px-6 py-4">
            <h2 className="text-base font-semibold text-[#14231D]">Antrean Tinjauan</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('verifikasi')}
              className="text-xs font-medium text-[#0E5A3E] hover:underline"
            >
              Lihat semua
            </button>
          </div>
          {urgentQueue.length === 0 ? (
            <div className="flex flex-1 items-center justify-center px-6 py-12 text-center text-sm text-[#66756F]">
              Semua dokumen yang masuk telah selesai ditinjau.
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between">
              <div className="divide-y divide-[#EAEEEC]">
                {urgentQueue.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-[#F9FBFA]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-[#14231D]">{sub.title}</div>
                      <div className="mt-0.5 truncate text-xs text-[#66756F]">
                        {sub.teacherName} · {CATEGORY_MAP[sub.category]?.shortLabel} ·{' '}
                        <span className={STATUS_LABELS[sub.status].colorClass}>
                          {STATUS_LABELS[sub.status].shortLabel}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectReview(sub)}
                      className="shrink-0 rounded-lg border border-[#DCE2DE] bg-white px-3 py-1.5 text-xs font-medium text-[#14231D] hover:bg-[#E9F2EE] hover:text-[#0E5A3E]"
                    >
                      Tinjau
                    </button>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#EAEEEC] bg-[#F9FBFA] px-6 py-3.5 text-xs text-[#495952]">
                <span className="font-data font-medium text-[#14231D]">
                  {metrics.pendingCount + metrics.revisionCount}
                </span>{' '}
                dokumen sedang menunggu verifikasi atau tindak lanjut revisi.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Matriks Kelengkapan per Guru */}
      <section className="overflow-hidden rounded-xl border border-[#DCE2DE] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#DCE2DE] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#14231D]">
              Matriks Kelengkapan per Guru
            </h2>
            <p className="mt-0.5 text-xs text-[#66756F]">
              Klik baris guru untuk memeriksa rincian dokumennya. Legenda: ✓ Disetujui · M Menunggu
              · R Revisi · — Belum.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-[#DCE2DE] bg-[#F9FBFA] text-xs font-medium text-[#66756F]">
              <tr>
                <th className="px-5 py-3">Guru & NIG</th>
                <th className="px-3 py-3">Mapel</th>
                {config.requiredCategories.map((catKey) => (
                  <th key={catKey} className="px-2 py-3 text-center whitespace-nowrap">
                    {CATEGORY_MAP[catKey]?.shortLabel}
                  </th>
                ))}
                <th className="px-5 py-3 text-right">Progres</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEEEC]">
              {matrix.length === 0 ? (
                <tr>
                  <td
                    colSpan={config.requiredCategories.length + 3}
                    className="px-6 py-10 text-center text-sm text-[#66756F]"
                  >
                    Belum ada guru aktif di direktori. Tambahkan melalui menu Direktori Guru.
                  </td>
                </tr>
              ) : (
                matrix.map((row) => (
                  <tr
                    key={row.roster.id}
                    onClick={() => handleJumpToTeacher(row.roster.nig)}
                    className="cursor-pointer hover:bg-[#F3F6F4]"
                  >
                    <td className="px-5 py-3">
                      <div className="font-medium text-[#14231D]">{row.roster.fullName}</div>
                      <div className="font-data text-xs text-[#66756F]">{row.roster.nig}</div>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#495952]">{row.roster.subject}</td>
                    {config.requiredCategories.map((catKey) => {
                      const st = row.categoryStatus[catKey];
                      const cell =
                        st === 'approved'
                          ? { text: '✓', cls: 'text-[#136A42] font-semibold', label: 'Disetujui' }
                          : st === 'pending'
                            ? { text: 'M', cls: 'text-[#8A6319] font-medium', label: 'Menunggu' }
                            : st === 'revision'
                              ? { text: 'R', cls: 'text-[#A8421B] font-semibold', label: 'Revisi' }
                              : { text: '—', cls: 'text-[#96A39D]', label: 'Belum' };
                      return (
                        <td
                          key={catKey}
                          title={`${CATEGORY_MAP[catKey]?.label}: ${cell.label}`}
                          aria-label={`${CATEGORY_MAP[catKey]?.label}: ${cell.label}`}
                          className={`font-data px-2 py-3 text-center text-xs ${cell.cls}`}
                        >
                          {cell.text}
                        </td>
                      );
                    })}
                    <td className="font-data px-5 py-3 text-right text-xs font-semibold text-[#14231D] whitespace-nowrap">
                      {row.completionRate}% ({row.submittedRequired}/{row.totalRequired})
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
