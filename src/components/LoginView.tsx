import React, { useState } from 'react';
import { ArrowRight, Eye, ShieldCheck, UserCheck } from 'lucide-react';
import {
  GRADE_LEVELS,
  HERO_CAMPUS_IMAGE,
  SCHOOL_NAME,
  SCHOOL_UNIT,
  SUBJECT_OPTIONS,
} from '../config/constants';
import type { GradeLevel } from '../types';
import { validateTeacherLoginForm } from '../utils/curriculum';
import { BrandMark } from './BrandMark';

interface LoginViewProps {
  loading: boolean;
  authError: string | null;
  onClearError: () => void;
  onTeacherGoogleLogin: (payload: {
    fullName: string;
    nig: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
  }) => Promise<void>;
  onAdminGoogleLogin: () => Promise<void>;
  onEnterPreview: (role: 'guru' | 'admin', teacherInput?: { fullName: string; nig: string }) => void;
}

export function LoginView({
  loading,
  authError,
  onClearError,
  onTeacherGoogleLogin,
  onAdminGoogleLogin,
  onEnterPreview,
}: LoginViewProps) {
  const [activeTab, setActiveTab] = useState<'guru' | 'admin'>('guru');
  const [fullName, setFullName] = useState('');
  const [nig, setNig] = useState('');
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[5]); // Matematika
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('Kelas 8');
  const [homeroomClass, setHomeroomClass] = useState('');
  const [showAdditional, setShowAdditional] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imgFailed, setImgFailed] = useState(false);

  const handleTabSwitch = (next: 'guru' | 'admin') => {
    setActiveTab(next);
    setErrors({});
    onClearError();
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    const fieldErrors = validateTeacherLoginForm({ fullName, nig });
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    await onTeacherGoogleLogin({
      fullName: fullName.trim(),
      nig: nig.trim().toUpperCase(),
      subject,
      gradeLevel,
      homeroomClass: homeroomClass.trim(),
    });
  };

  const handlePreviewTeacher = () => {
    const cleanName = fullName.trim() || 'Drs. Ahmad Fauzi';
    const cleanNig = nig.trim().toUpperCase() || 'AZ26-001';
    onEnterPreview('guru', { fullName: cleanName, nig: cleanNig });
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] lg:grid lg:grid-cols-12">
      {/* Panel Visual Kiri */}
      <aside className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#0E281E] p-8 lg:col-span-5 lg:min-h-screen lg:p-12">
        {!imgFailed ? (
          <img
            src={HERO_CAMPUS_IMAGE}
            alt="Gedung SMP Islam Al Azhar 26 Yogyakarta"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0E5A3E] via-[#0B3B2A] to-[#082219]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091C15]/92 via-[#091C15]/22 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#091C15]/55 to-transparent"
        />

        <div className="relative z-10">
          <BrandMark light size="md" />
        </div>

        <div className="relative z-10 mt-10 max-w-md lg:mt-0">
          <p className="mb-2 text-xs font-medium tracking-wide text-white/90 drop-shadow-xs">
            Yayasan Pesantren Islam Al Azhar
          </p>
          <h1 className="font-display-serif text-3xl font-semibold leading-tight text-white drop-shadow-xs lg:text-4xl">
            Arsip Administrasi Guru dalam Satu Portal Tertib
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/90 lg:text-[15px]">
            Sistem pengumpulan, peninjauan, dan pemantauan perangkat pembelajaran {SCHOOL_UNIT}{' '}
            {SCHOOL_NAME} Yogyakarta. Seluruh data tersimpan di Firebase dan dapat diakses lintas
            perangkat.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/20 pt-5 text-xs text-white/80">
            <span>ATP & Silabus</span>
            <span aria-hidden="true">·</span>
            <span>Modul Ajar</span>
            <span aria-hidden="true">·</span>
            <span>Prota & Promes</span>
            <span aria-hidden="true">·</span>
            <span>Bank Soal & Jurnal</span>
          </div>
        </div>
      </aside>

      {/* Panel Formulir Login Kanan */}
      <main className="flex items-center justify-center px-6 py-12 lg:col-span-7 lg:px-16">
        <div className="w-full max-w-[460px]">
          <div className="mb-8">
            <p className="text-xs font-medium text-[#0E5A3E]">
              {SCHOOL_UNIT} · {SCHOOL_NAME}
            </p>
            <h2 className="font-display-serif mt-2 text-2xl font-semibold text-[#14231D] sm:text-3xl">
              Masuk ke Portal
            </h2>
            <p className="mt-2 text-sm text-[#495952]">
              Pilih jenis akses sesuai peran Anda untuk mengelola atau memantau administrasi guru.
            </p>
          </div>

          {/* Switcher Peran */}
          <div
            role="tablist"
            aria-label="Pilihan akses portal"
            className="mb-7 grid grid-cols-2 gap-1 rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'guru'}
              onClick={() => handleTabSwitch('guru')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'guru'
                  ? 'bg-white text-[#14231D] shadow-xs'
                  : 'text-[#495952] hover:text-[#14231D]'
              }`}
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              Portal Guru
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'admin'}
              onClick={() => handleTabSwitch('admin')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === 'admin'
                  ? 'bg-white text-[#14231D] shadow-xs'
                  : 'text-[#495952] hover:text-[#14231D]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Admin Kurikulum
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-[#ECCBC0] bg-[#FDF5F2] px-4 py-3 text-sm text-[#8F3515]"
            >
              {authError}
            </div>
          )}

          {activeTab === 'guru' ? (
            <form onSubmit={handleTeacherSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="teacher-name"
                  className="mb-1.5 block text-sm font-medium text-[#14231D]"
                >
                  Nama Lengkap Guru
                </label>
                <input
                  id="teacher-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Contoh: Drs. Ahmad Fauzi"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                  }}
                  aria-invalid={Boolean(errors.fullName)}
                  className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#14231D] placeholder:text-[#8A9791] transition-colors ${
                    errors.fullName
                      ? 'border-[#C2542D] focus:border-[#C2542D]'
                      : 'border-[#C4CEC8] focus:border-[#0E5A3E]'
                  }`}
                />
                {errors.fullName && (
                  <p className="mt-1.5 text-xs text-[#A8421B]">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="teacher-nig"
                  className="mb-1.5 block text-sm font-medium text-[#14231D]"
                >
                  Nomor Induk Guru (NIG / NIP)
                </label>
                <input
                  id="teacher-nig"
                  name="nig"
                  type="text"
                  placeholder="Contoh: AZ26-001"
                  value={nig}
                  onChange={(e) => {
                    setNig(e.target.value);
                    if (errors.nig) setErrors((prev) => ({ ...prev, nig: '' }));
                  }}
                  aria-invalid={Boolean(errors.nig)}
                  className={`font-data w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#14231D] placeholder:font-sans placeholder:text-[#8A9791] transition-colors ${
                    errors.nig
                      ? 'border-[#C2542D] focus:border-[#C2542D]'
                      : 'border-[#C4CEC8] focus:border-[#0E5A3E]'
                  }`}
                />
                {errors.nig && <p className="mt-1.5 text-xs text-[#A8421B]">{errors.nig}</p>}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowAdditional((prev) => !prev)}
                  className="text-xs font-medium text-[#0E5A3E] underline-offset-4 hover:underline"
                >
                  {showAdditional
                    ? 'Sembunyikan mata pelajaran & kelas'
                    : 'Lengkapi mata pelajaran & kelas (untuk login pertama)'}
                </button>
              </div>

              {showAdditional && (
                <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#DCE2DE] bg-white p-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="teacher-subject"
                      className="mb-1 block text-xs font-medium text-[#495952]"
                    >
                      Mata Pelajaran Utama
                    </label>
                    <select
                      id="teacher-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                    >
                      {SUBJECT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="teacher-grade"
                      className="mb-1 block text-xs font-medium text-[#495952]"
                    >
                      Jenjang Kelas
                    </label>
                    <select
                      id="teacher-grade"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
                      className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                    >
                      {GRADE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="teacher-homeroom"
                      className="mb-1 block text-xs font-medium text-[#495952]"
                    >
                      Wali Kelas (Opsional)
                    </label>
                    <input
                      id="teacher-homeroom"
                      type="text"
                      placeholder="Contoh: 8A"
                      value={homeroomClass}
                      onChange={(e) => setHomeroomClass(e.target.value)}
                      className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2 text-sm text-[#14231D]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E5A3E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A4630] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Memverifikasi akun…' : 'Masuk dengan Akun Google'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              <p className="text-xs leading-relaxed text-[#66756F]">
                Verifikasi Google memastikan identitas Nama dan NIG Anda aman serta sinkron di
                berbagai perangkat dan peramban melalui database Firebase.
              </p>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="rounded-lg border border-[#DCE2DE] bg-white p-5">
                <h3 className="text-sm font-semibold text-[#14231D]">
                  Akses Koordinator & Staf Kurikulum
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#495952]">
                  Gunakan akun Google koordinator atau email staf kurikulum yang telah didaftarkan
                  pada daftar izin untuk membuka dasbor pemantauan, verifikasi dokumen, dan kelola
                  direktori guru.
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void onAdminGoogleLogin()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E5A3E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A4630] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Memeriksa izin admin…' : 'Masuk Admin dengan Akun Google'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              <p className="text-xs leading-relaxed text-[#66756F]">
                Akses staf baru dapat ditambahkan oleh Koordinator Bidang Kurikulum melalui menu
                Direktori → Staf Kurikulum.
              </p>
            </div>
          )}

          {/* Pratinjau Antarmuka Tanpa Login Google */}
          <div className="mt-9 border-t border-[#DCE2DE] pt-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#66756F]">
                Ingin melihat alur aplikasi terlebih dahulu?
              </p>
              <button
                type="button"
                onClick={() =>
                  activeTab === 'guru' ? handlePreviewTeacher() : onEnterPreview('admin')
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#0E5A3E] underline-offset-4 hover:underline"
              >
                <Eye className="h-3.5 w-3.5" />
                {activeTab === 'guru' ? 'Pratinjau Portal Guru' : 'Pratinjau Dasbor Admin'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
