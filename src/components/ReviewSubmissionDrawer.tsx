import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, X } from 'lucide-react';
import { CATEGORY_MAP, STATUS_LABELS, VALIDATION_LIMITS } from '../config/constants';
import type { Submission, SubmissionStatus } from '../types';
import { formatDateTimeId, formatFileSize } from '../utils/curriculum';

interface ReviewSubmissionDrawerProps {
  submission: Submission | null;
  onClose: () => void;
  saving: boolean;
  onSaveReview: (payload: {
    submissionId: string;
    status: SubmissionStatus;
    reviewNote: string;
  }) => Promise<void>;
  onDownloadAttachment: (submission: Submission) => Promise<void>;
}

export function ReviewSubmissionDrawer({
  submission,
  onClose,
  saving,
  onSaveReview,
  onDownloadAttachment,
}: ReviewSubmissionDrawerProps) {
  const [status, setStatus] = useState<SubmissionStatus>('approved');
  const [reviewNote, setReviewNote] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!submission) return;
    setStatus(submission.status);
    setReviewNote(submission.reviewNote || '');
    setValidationError('');
  }, [submission]);

  if (!submission) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'revision' && reviewNote.trim().length < 5) {
      setValidationError('Mohon sertakan catatan revisi minimal 5 karakter agar guru jelas memperbaiki dokumen.');
      return;
    }
    setValidationError('');
    await onSaveReview({
      submissionId: submission.id,
      status,
      reviewNote: reviewNote.trim(),
    });
  };

  const categoryMeta = CATEGORY_MAP[submission.category];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-drawer-title"
    >
      <button
        type="button"
        aria-label="Tutup panel tinjauan"
        onClick={onClose}
        className="absolute inset-0 bg-[#14231D]/40"
      />
      <div className="relative flex h-full w-full max-w-lg flex-col border-l border-[#DCE2DE] bg-white">
        <div className="flex items-start justify-between border-b border-[#DCE2DE] px-6 py-4">
          <div className="min-w-0 pr-4">
            <p className="text-xs text-[#66756F]">
              {categoryMeta?.label} · Semester {submission.semester} {submission.academicYear}
            </p>
            <h2
              id="review-drawer-title"
              className="font-display-serif mt-1 text-lg font-semibold text-[#14231D]"
            >
              {submission.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup drawer"
            className="rounded-lg p-1.5 text-[#495952] hover:bg-[#EEF2F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Metadata Guru */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-[#DCE2DE] pb-5 text-sm">
            <div>
              <dt className="text-xs text-[#66756F]">Nama Guru</dt>
              <dd className="mt-0.5 font-medium text-[#14231D]">{submission.teacherName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#66756F]">NIG / NIP</dt>
              <dd className="font-data mt-0.5 text-[#14231D]">{submission.teacherNig}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#66756F]">Mata Pelajaran</dt>
              <dd className="mt-0.5 text-[#14231D]">{submission.subject}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#66756F]">Jenjang</dt>
              <dd className="mt-0.5 text-[#14231D]">{submission.gradeLevel}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#66756F]">Terakhir Diperbarui</dt>
              <dd className="font-data mt-0.5 text-xs text-[#495952]">
                {formatDateTimeId(submission.updatedAtIso)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#66756F]">Status Saat Ini</dt>
              <dd className={`mt-0.5 text-sm font-medium ${STATUS_LABELS[submission.status].colorClass}`}>
                {STATUS_LABELS[submission.status].label}
              </dd>
            </div>
          </dl>

          {/* Keterangan Guru */}
          <div>
            <h3 className="text-xs font-medium text-[#66756F]">Catatan dari Guru</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#495952]">
              {submission.description || 'Tidak ada catatan tambahan.'}
            </p>
          </div>

          {/* Akses Berkas / Tautan */}
          <div className="rounded-lg border border-[#DCE2DE] bg-[#F6F8F7] p-4">
            <div className="text-xs text-[#66756F]">
              {submission.storageType === 'link' ? 'Tautan Cloud' : 'Lampiran Berkas Langsung'}
            </div>
            {submission.storageType === 'link' ? (
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="font-data min-w-0 flex-1 truncate text-xs text-[#14231D]">
                  {submission.externalUrl}
                </span>
                <a
                  href={submission.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#0E5A3E] border border-[#C4CEC8] hover:bg-[#E9F2EE]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Buka
                </a>
              </div>
            ) : (
              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[#14231D]">
                    {submission.fileName || 'Dokumen lampiran'}
                  </div>
                  <div className="font-data text-xs text-[#66756F]">
                    {formatFileSize(submission.fileSizeBytes)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onDownloadAttachment(submission)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#C4CEC8] bg-white px-3 py-1.5 text-xs font-medium text-[#0E5A3E] hover:bg-[#E9F2EE]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh
                </button>
              </div>
            )}
          </div>

          {/* Formulir Verifikasi */}
          <form id="review-form" onSubmit={handleSubmit} className="space-y-4 border-t border-[#DCE2DE] pt-5">
            <div>
              <span className="mb-2 block text-sm font-medium text-[#14231D]">
                Keputusan Verifikasi
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] p-1">
                {(['approved', 'revision', 'pending'] as SubmissionStatus[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setStatus(opt);
                      setValidationError('');
                    }}
                    className={`rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      status === opt
                        ? 'bg-white text-[#14231D] shadow-xs'
                        : 'text-[#495952] hover:text-[#14231D]'
                    }`}
                  >
                    {STATUS_LABELS[opt].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="review-note" className="mb-1.5 block text-sm font-medium text-[#14231D]">
                Catatan Reviewer
              </label>
              <textarea
                id="review-note"
                rows={4}
                placeholder="Tuliskan apresiasi atau bagian yang perlu diperbaiki guru..."
                value={reviewNote}
                onChange={(e) => {
                  setReviewNote(e.target.value);
                  if (validationError) setValidationError('');
                }}
                maxLength={VALIDATION_LIMITS.REVIEW_NOTE_MAX}
                className="w-full resize-none rounded-lg border border-[#C4CEC8] bg-white px-3.5 py-2.5 text-sm text-[#14231D] placeholder:text-[#8A9791]"
              />
              {validationError && (
                <p className="mt-1 text-xs text-[#A8421B]">{validationError}</p>
              )}
            </div>

            {submission.reviewedByName && (
              <p className="text-xs text-[#66756F]">
                Terakhir ditinjau oleh {submission.reviewedByName}
                {submission.reviewedAtIso ? ` · ${formatDateTimeId(submission.reviewedAtIso)}` : ''}
              </p>
            )}
          </form>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#DCE2DE] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DCE2DE] px-4 py-2 text-sm font-medium text-[#495952] hover:bg-[#F6F8F7]"
          >
            Tutup
          </button>
          <button
            type="submit"
            form="review-form"
            disabled={saving}
            className="rounded-lg bg-[#0E5A3E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A4630] disabled:opacity-60"
          >
            {saving ? 'Menyimpan…' : 'Simpan Verifikasi'}
          </button>
        </div>
      </div>
    </div>
  );
}
