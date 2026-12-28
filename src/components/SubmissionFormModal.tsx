import React, { useEffect, useRef, useState } from 'react';
import { Link2, Upload, X } from 'lucide-react';
import {
  ALLOWED_FILE_EXTENSIONS,
  DOC_CATEGORIES,
  GRADE_LEVELS,
  SUBJECT_OPTIONS,
  VALIDATION_LIMITS,
} from '../config/constants';
import type {
  DocCategory,
  GradeLevel,
  SemesterConfig,
  SemesterType,
  StorageType,
  Submission,
  SubmissionFilePayload,
} from '../types';
import { formatFileSize, validateSubmissionInput } from '../utils/curriculum';

interface SubmissionFormModalProps {
  open: boolean;
  onClose: () => void;
  config: SemesterConfig;
  defaultSubject: string;
  defaultGradeLevel: GradeLevel;
  defaultCategory?: DocCategory;
  editingSubmission?: Submission | null;
  saving: boolean;
  onSubmit: (payload: {
    editingId?: string;
    category: DocCategory;
    title: string;
    subject: string;
    gradeLevel: GradeLevel;
    academicYear: string;
    semester: SemesterType;
    description: string;
    storageType: StorageType;
    externalUrl: string;
    filePayload?: Omit<SubmissionFilePayload, 'ownerUid'> | null;
  }) => Promise<void>;
}

export function SubmissionFormModal({
  open,
  onClose,
  config,
  defaultSubject,
  defaultGradeLevel,
  defaultCategory,
  editingSubmission,
  saving,
  onSubmit,
}: SubmissionFormModalProps) {
  const [category, setCategory] = useState<DocCategory>(defaultCategory || 'modul_ajar');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(defaultSubject || SUBJECT_OPTIONS[0]);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(defaultGradeLevel || 'Kelas 8');
  const [semester, setSemester] = useState<SemesterType>(config.semester);
  const [academicYear, setAcademicYear] = useState(config.academicYear);
  const [description, setDescription] = useState('');
  const [storageType, setStorageType] = useState<StorageType>('link');
  const [externalUrl, setExternalUrl] = useState('');
  const [filePayload, setFilePayload] = useState<Omit<SubmissionFilePayload, 'ownerUid'> | null>(
    null
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFilePayload(null);

    if (editingSubmission) {
      setCategory(editingSubmission.category);
      setTitle(editingSubmission.title);
      setSubject(editingSubmission.subject);
      setGradeLevel(editingSubmission.gradeLevel);
      setSemester(editingSubmission.semester);
      setAcademicYear(editingSubmission.academicYear);
      setDescription(editingSubmission.description);
      setStorageType(editingSubmission.storageType);
      setExternalUrl(editingSubmission.externalUrl);
    } else {
      setCategory(defaultCategory || 'modul_ajar');
      setTitle('');
      setSubject(defaultSubject || SUBJECT_OPTIONS[0]);
      setGradeLevel(defaultGradeLevel || 'Kelas 8');
      setSemester(config.semester);
      setAcademicYear(config.academicYear);
      setDescription('');
      setStorageType('link');
      setExternalUrl('');
    }
  }, [open, editingSubmission, defaultCategory, defaultSubject, defaultGradeLevel, config]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > VALIDATION_LIMITS.FILE_BYTES_MAX) {
      setFilePayload(null);
      setErrors((prev) => ({
        ...prev,
        file: `Ukuran berkas (${formatFileSize(file.size)}) melebihi batas 512 KB. Silakan unggah ke Google Drive dan gunakan tab Tautan Cloud.`,
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setFilePayload({
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        dataBase64: base64,
      });
      setErrors((prev) => ({ ...prev, file: '' }));
    };
    reader.onerror = () => {
      setErrors((prev) => ({ ...prev, file: 'Gagal membaca berkas yang dipilih.' }));
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSubmissionInput({
      title,
      category,
      subject,
      gradeLevel,
      description,
      storageType,
      externalUrl,
      fileName: filePayload?.fileName || editingSubmission?.fileName || '',
      fileSizeBytes: filePayload?.fileSizeBytes ?? editingSubmission?.fileSizeBytes ?? 0,
      hasExistingAttachment: Boolean(editingSubmission?.hasAttachment),
    });

    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    await onSubmit({
      editingId: editingSubmission?.id,
      category,
      title: title.trim(),
      subject,
      gradeLevel,
      academicYear: academicYear.trim(),
      semester,
      description: description.trim(),
      storageType,
      externalUrl: storageType === 'link' ? externalUrl.trim() : '',
      filePayload: storageType === 'attachment' ? filePayload : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-modal-title"
    >
      <button
        type="button"
        aria-label="Tutup formulir unggah"
        onClick={onClose}
        className="absolute inset-0 bg-[#14231D]/45"
      />
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#DCE2DE] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCE2DE] px-6 py-4">
          <div>
            <h2
              id="submission-modal-title"
              className="font-display-serif text-lg font-semibold text-[#14231D]"
            >
              {editingSubmission ? 'Perbarui Administrasi Guru' : 'Unggah Administrasi Guru'}
            </h2>
            <p className="mt-0.5 text-xs text-[#66756F]">
              Tersimpan langsung pada arsip kurikulum · Semester {semester} {academicYear}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-[#495952] hover:bg-[#EEF2F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate className="flex-1 overflow-y-auto px-6 py-5">
          {editingSubmission?.status === 'revision' && editingSubmission.reviewNote && (
            <div className="mb-5 rounded-lg border border-[#ECCBC0] bg-[#FDF5F2] px-4 py-3 text-sm">
              <div className="font-medium text-[#8F3515]">Catatan Revisi Kurikulum</div>
              <p className="mt-1 text-[#6C2E18]">{editingSubmission.reviewNote}</p>
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-category" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                  Kategori Administrasi
                </label>
                <select
                  id="sub-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DocCategory)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2.5 text-sm text-[#14231D]"
                >
                  {DOC_CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sub-grade" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                  Jenjang Kelas
                </label>
                <select
                  id="sub-grade"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2.5 text-sm text-[#14231D]"
                >
                  {GRADE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sub-title" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Judul Dokumen
              </label>
              <input
                id="sub-title"
                type="text"
                placeholder="Contoh: Modul Ajar Persamaan Linear Kelas VIII"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
                }}
                aria-invalid={Boolean(errors.title)}
                className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#14231D] placeholder:text-[#8A9791] ${
                  errors.title ? 'border-[#C2542D]' : 'border-[#C4CEC8]'
                }`}
              />
              {errors.title && <p className="mt-1 text-xs text-[#A8421B]">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="sub-subject" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                  Mata Pelajaran
                </label>
                <select
                  id="sub-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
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
                <label htmlFor="sub-semester" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                  Semester
                </label>
                <select
                  id="sub-semester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value as SemesterType)}
                  className="w-full rounded-lg border border-[#C4CEC8] bg-white px-3 py-2.5 text-sm text-[#14231D]"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>

            {/* Metode Unggah */}
            <div>
              <span className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Sumber Dokumen
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setStorageType('link');
                    setErrors((prev) => ({ ...prev, file: '' }));
                  }}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    storageType === 'link'
                      ? 'bg-white text-[#14231D] shadow-xs'
                      : 'text-[#495952] hover:text-[#14231D]'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Tautan Google Drive / Cloud
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStorageType('attachment');
                    setErrors((prev) => ({ ...prev, externalUrl: '' }));
                  }}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    storageType === 'attachment'
                      ? 'bg-white text-[#14231D] shadow-xs'
                      : 'text-[#495952] hover:text-[#14231D]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah Berkas (≤ 512 KB)
                </button>
              </div>

              {storageType === 'link' ? (
                <div className="mt-3">
                  <label htmlFor="sub-url" className="sr-only">
                    Tautan Dokumen
                  </label>
                  <input
                    id="sub-url"
                    type="url"
                    placeholder="https://drive.google.com/file/d/..."
                    value={externalUrl}
                    onChange={(e) => {
                      setExternalUrl(e.target.value);
                      if (errors.externalUrl) setErrors((prev) => ({ ...prev, externalUrl: '' }));
                    }}
                    className={`font-data w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#14231D] placeholder:font-sans placeholder:text-[#8A9791] ${
                      errors.externalUrl ? 'border-[#C2542D]' : 'border-[#C4CEC8]'
                    }`}
                  />
                  {errors.externalUrl ? (
                    <p className="mt-1 text-xs text-[#A8421B]">{errors.externalUrl}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#66756F]">
                      Direkomendasikan untuk berkas berukuran besar. Pastikan akses tautan diatur
                      ke “Siapa saja yang memiliki link dapat melihat”.
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3">
                  <input
                    ref={fileInputRef}
                    id="sub-file"
                    type="file"
                    accept={ALLOWED_FILE_EXTENSIONS.join(',')}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex w-full flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors hover:bg-[#F6F8F7] ${
                      errors.file ? 'border-[#C2542D] bg-[#FDF5F2]' : 'border-[#B6C2BC] bg-white'
                    }`}
                  >
                    <Upload className="h-5 w-5 text-[#0E5A3E]" />
                    <span className="mt-2 text-sm font-medium text-[#14231D]">
                      {filePayload?.fileName ||
                        (editingSubmission?.hasAttachment ? editingSubmission.fileName : 'Pilih berkas administrasi')}
                    </span>
                    <span className="mt-1 text-xs text-[#66756F]">
                      {filePayload
                        ? `${formatFileSize(filePayload.fileSizeBytes)} · Siap diunggah`
                        : editingSubmission?.hasAttachment
                          ? `${formatFileSize(editingSubmission.fileSizeBytes)} · Klik untuk mengganti berkas`
                          : `Format: ${ALLOWED_FILE_EXTENSIONS.join(', ')} · Maksimal 512 KB`}
                    </span>
                  </button>
                  {errors.file && <p className="mt-1.5 text-xs text-[#A8421B]">{errors.file}</p>}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="sub-desc" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="sub-desc"
                rows={3}
                placeholder="Keterangan singkat perangkat, kelas sasaran, atau perubahan revisi..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={VALIDATION_LIMITS.DESCRIPTION_MAX}
                className="w-full resize-none rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D] placeholder:text-[#8A9791]"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-[#A8421B]">{errors.description}</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#DCE2DE] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#DCE2DE] px-4 py-2 text-sm font-medium text-[#495952] hover:bg-[#F6F8F7]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0E5A3E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A4630] disabled:opacity-60"
            >
              {saving
                ? 'Menyimpan…'
                : editingSubmission
                  ? 'Simpan & Ajukan Ulang'
                  : 'Kirim Administrasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
