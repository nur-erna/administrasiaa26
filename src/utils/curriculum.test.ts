import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvReport,
  computeAdminMetrics,
  computeTeacherMatrix,
  emailToStaffKey,
  filterSubmissions,
  formatFileSize,
  matchesRosterIdentity,
  nigToDocId,
  validateSubmissionInput,
  validateTeacherLoginForm,
} from './curriculum';
import type { Submission, TeacherRosterEntry } from '../types';

const sampleRoster: TeacherRosterEntry[] = [
  {
    id: 'AZ26-001',
    nig: 'AZ26-001',
    fullName: 'Drs. Ahmad Fauzi',
    subject: 'Matematika',
    gradeLevel: 'Kelas 8',
    homeroomClass: '8A',
    active: true,
    updatedByUid: 'admin1',
  },
  {
    id: 'AZ26-002',
    nig: 'AZ26-002',
    fullName: 'Siti Rahmawati, S.Pd.',
    subject: 'Bahasa Indonesia',
    gradeLevel: 'Kelas 7',
    homeroomClass: '7B',
    active: true,
    updatedByUid: 'admin1',
  },
];

const sampleSubmissions: Submission[] = [
  {
    id: 'sub1',
    ownerUid: 'u1',
    teacherNig: 'AZ26-001',
    teacherName: 'Drs. Ahmad Fauzi',
    subject: 'Matematika',
    gradeLevel: 'Kelas 8',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    category: 'modul_ajar',
    title: 'Modul Ajar Teorema Pythagoras',
    description: 'Dilengkapi LKPD diferensiasi',
    storageType: 'link',
    externalUrl: 'https://drive.google.com/file/d/abc123/view',
    fileName: '',
    fileSizeBytes: 0,
    mimeType: '',
    hasAttachment: false,
    status: 'approved',
    reviewNote: 'Sudah lengkap.',
    reviewedByUid: 'admin1',
    reviewedByName: 'Koordinator Kurikulum',
    updatedAtIso: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 'sub2',
    ownerUid: 'u2',
    teacherNig: 'AZ26-002',
    teacherName: 'Siti Rahmawati, S.Pd.',
    subject: 'Bahasa Indonesia',
    gradeLevel: 'Kelas 7',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    category: 'modul_ajar',
    title: 'Modul Ajar Teks Deskripsi',
    description: 'Revisi rubrik asesmen formatif',
    storageType: 'attachment',
    externalUrl: '',
    fileName: 'modul-deskripsi.pdf',
    fileSizeBytes: 245760,
    mimeType: 'application/pdf',
    hasAttachment: true,
    status: 'revision',
    reviewNote: 'Mohon tambahkan indikator ketercapaian.',
    reviewedByUid: 'admin1',
    reviewedByName: 'Koordinator Kurikulum',
    updatedAtIso: '2026-12-22T09:30:00.000Z',
  },
];

test('nigToDocId and emailToStaffKey produce Firestore-safe keys', () => {
  assert.equal(nigToDocId(' az26 / 001 '), 'AZ26_001');
  assert.equal(emailToStaffKey('Staf.Kurikulum@AlAzhar26.sch.id'), 'staf_kurikulum_alazhar26_sch_id');
});

test('validateTeacherLoginForm rejects empty or invalid inputs', () => {
  const emptyErr = validateTeacherLoginForm({ fullName: '', nig: '' });
  assert.ok(emptyErr.fullName);
  assert.ok(emptyErr.nig);

  const okErr = validateTeacherLoginForm({ fullName: 'Drs. Ahmad Fauzi', nig: 'AZ26-001' });
  assert.equal(Object.keys(okErr).length, 0);
});

test('validateSubmissionInput validates URLs and file size limits', () => {
  const badUrl = validateSubmissionInput({
    title: 'Modul Ajar Bab 1',
    category: 'modul_ajar',
    subject: 'Matematika',
    gradeLevel: 'Kelas 8',
    description: '',
    storageType: 'link',
    externalUrl: 'ftp://invalid.example.com/file',
    fileName: '',
    fileSizeBytes: 0,
  });
  assert.ok(badUrl.externalUrl);

  const oversized = validateSubmissionInput({
    title: 'Modul Ajar Bab 1',
    category: 'modul_ajar',
    subject: 'Matematika',
    gradeLevel: 'Kelas 8',
    description: '',
    storageType: 'attachment',
    externalUrl: '',
    fileName: 'besar.pdf',
    fileSizeBytes: 600000,
  });
  assert.ok(oversized.file);

  const valid = validateSubmissionInput({
    title: 'Modul Ajar Bab 1',
    category: 'modul_ajar',
    subject: 'Matematika',
    gradeLevel: 'Kelas 8',
    description: 'Catatan singkat',
    storageType: 'link',
    externalUrl: 'https://drive.google.com/drive/folders/xyz',
    fileName: '',
    fileSizeBytes: 0,
  });
  assert.equal(Object.keys(valid).length, 0);
});

test('matchesRosterIdentity matches case-insensitively on active roster', () => {
  const found = matchesRosterIdentity(sampleRoster, 'az26-001', 'drs. ahmad   fauzi');
  assert.equal(found?.id, 'AZ26-001');
  assert.equal(matchesRosterIdentity(sampleRoster, 'AZ26-999', 'Tidak Ada'), undefined);
});

test('computeAdminMetrics and computeTeacherMatrix calculate exact rates', () => {
  const required = ['atp_silabus', 'modul_ajar'] as const;
  const matrix = computeTeacherMatrix(sampleRoster, sampleSubmissions, [...required], 'Ganjil');
  assert.equal(matrix[0].submittedRequired, 1);
  assert.equal(matrix[0].approvedRequired, 1);
  assert.equal(matrix[0].completionRate, 50);
  assert.equal(matrix[1].categoryStatus.modul_ajar, 'revision');

  const metrics = computeAdminMetrics(sampleRoster, sampleSubmissions, [...required], 'Ganjil');
  assert.equal(metrics.totalActiveTeachers, 2);
  assert.equal(metrics.approvedCount, 1);
  assert.equal(metrics.revisionCount, 1);
  assert.equal(metrics.overallCompletionRate, 50);
});

test('filterSubmissions and buildCsvReport work deterministically', () => {
  const filtered = filterSubmissions(sampleSubmissions, {
    query: 'pythagoras',
    category: 'all',
    status: 'approved',
    semester: 'Ganjil',
    subject: 'all',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'sub1');

  const csv = buildCsvReport(sampleRoster, sampleSubmissions, ['modul_ajar'], 'Ganjil');
  assert.ok(csv.includes('Drs. Ahmad Fauzi'));
  assert.ok(csv.includes('Disetujui'));
  assert.ok(csv.includes('Revisi'));
});

test('formatFileSize renders human readable units', () => {
  assert.equal(formatFileSize(0), 'Tautan Cloud');
  assert.equal(formatFileSize(2048), '2.0 KB');
});
