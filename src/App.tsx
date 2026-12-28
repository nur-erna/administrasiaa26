import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  CheckSquare,
  FileSpreadsheet,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Settings,
  UserCircle,
  Users,
} from 'lucide-react';
import { AppShell, type NavItem } from './components/AppShell';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { ReviewSubmissionDrawer } from './components/ReviewSubmissionDrawer';
import { SubmissionFormModal } from './components/SubmissionFormModal';
import { TeacherWorkspace } from './components/TeacherWorkspace';
import { BOOTSTRAPPED_ADMIN_EMAIL, DEFAULT_SEMESTER_CONFIG } from './config/constants';
import {
  PREVIEW_ROSTER,
  PREVIEW_SEMESTER_CONFIG,
  PREVIEW_STAFF,
  PREVIEW_SUBMISSIONS,
} from './data/previewSeed';
import { auth, googleProvider } from './lib/firebase';
import {
  checkIsAdminUser,
  createSubmission,
  deleteRosterEntry,
  deleteStaffInvite,
  deleteSubmissionRecord,
  ensureAdminMemberDoc,
  fetchSemesterConfig,
  fetchStaffAllowlist,
  fetchSubmissionFile,
  fetchSubmissions,
  fetchTeacherProfile,
  fetchTeacherRoster,
  reviewSubmissionByAdmin,
  saveRosterEntry,
  saveSemesterConfig,
  saveStaffInvite,
  updateSubmissionByTeacher,
  upsertTeacherProfile,
} from './services/firestoreService';
import type {
  AdminRole,
  DocCategory,
  GradeLevel,
  SemesterConfig,
  SemesterType,
  StaffInvite,
  StorageType,
  Submission,
  SubmissionFilePayload,
  SubmissionStatus,
  TeacherRosterEntry,
  UserSession,
} from './types';
import { emailToStaffKey, matchesRosterIdentity, nigToDocId } from './utils/curriculum';

const PREVIEW_STORAGE_KEY = 'smpia26_kurikulum_preview_v1';

interface PreviewState {
  config: SemesterConfig;
  roster: TeacherRosterEntry[];
  staffList: StaffInvite[];
  submissions: Submission[];
  fileMap: Record<string, SubmissionFilePayload>;
}

function loadPreviewState(): PreviewState {
  try {
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PreviewState;
      if (parsed?.config && Array.isArray(parsed?.submissions) && Array.isArray(parsed?.roster)) {
        return {
          ...parsed,
          fileMap: parsed.fileMap || {},
        };
      }
    }
  } catch {
    // fallback ke data awal deterministik
  }
  return {
    config: PREVIEW_SEMESTER_CONFIG,
    roster: PREVIEW_ROSTER,
    staffList: PREVIEW_STAFF,
    submissions: PREVIEW_SUBMISSIONS,
    fileMap: {},
  };
}

function savePreviewState(state: PreviewState): void {
  try {
    window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // abaikan jika kuota localStorage penuh
  }
}

function triggerBase64Download(file: SubmissionFilePayload): void {
  const binary = window.atob(file.dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: file.mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.fileName || 'dokumen';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('popup-closed-by-user')) {
    return 'Jendela login Google ditutup sebelum selesai. Silakan coba lagi.';
  }
  if (msg.includes('unauthorized-domain')) {
    return 'Domain ini belum diizinkan pada Firebase Authentication. Tambahkan domain Netlify di Firebase Console → Authentication → Authorized domains.';
  }
  if (msg.includes('network-request-failed')) {
    return 'Koneksi jaringan terputus. Periksa internet Anda lalu coba kembali.';
  }
  return 'Gagal masuk. Pastikan akun Google aktif dan terverifikasi.';
}

function AppContent() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [session, setSession] = useState<UserSession | null>(null);

  const [config, setConfig] = useState<SemesterConfig>(DEFAULT_SEMESTER_CONFIG);
  const [roster, setRoster] = useState<TeacherRosterEntry[]>([]);
  const [staffList, setStaffList] = useState<StaffInvite[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [previewFiles, setPreviewFiles] = useState<Record<string, SubmissionFilePayload>>({});

  const [activeNav, setActiveNav] = useState<string>('ringkasan');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal & Drawer
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDefaultCat, setUploadDefaultCat] = useState<DocCategory | undefined>();
  const [editingSub, setEditingSub] = useState<Submission | null>(null);
  const [saving, setSaving] = useState(false);
  const [reviewingSub, setReviewingSub] = useState<Submission | null>(null);
  const [deletingSub, setDeletingSub] = useState<Submission | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const persistPreview = useCallback(
    (next: Partial<PreviewState>) => {
      const merged: PreviewState = {
        config: next.config ?? config,
        roster: next.roster ?? roster,
        staffList: next.staffList ?? staffList,
        submissions: next.submissions ?? submissions,
        fileMap: next.fileMap ?? previewFiles,
      };
      savePreviewState(merged);
    },
    [config, roster, staffList, submissions, previewFiles]
  );

  const loadFirebaseWorkspace = useCallback(async (userSession: UserSession) => {
    setDataLoading(true);
    try {
      const isAdmin = userSession.role === 'admin';
      const [cfg, rosterData, subData] = await Promise.all([
        fetchSemesterConfig().catch(() => DEFAULT_SEMESTER_CONFIG),
        fetchTeacherRoster(isAdmin).catch(() => []),
        fetchSubmissions({ isAdminUser: isAdmin, uid: userSession.uid }),
      ]);
      setConfig(cfg);
      setRoster(rosterData);
      setSubmissions(subData);

      if (isAdmin) {
        const staff = await fetchStaffAllowlist().catch(() => []);
        setStaffList(staff);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  const enterPreview = useCallback(
    (role: 'guru' | 'admin', teacherInput?: { fullName: string; nig: string }) => {
      const stored = loadPreviewState();
      setConfig(stored.config);
      setRoster(stored.roster);
      setStaffList(stored.staffList);
      setSubmissions(stored.submissions);
      setPreviewFiles(stored.fileMap);

      const userSession: UserSession =
        role === 'admin'
          ? {
              mode: 'preview',
              role: 'admin',
              adminRole: 'koordinator',
              uid: 'preview-admin',
              email: BOOTSTRAPPED_ADMIN_EMAIL,
              fullName: 'Erna Resindra',
            }
          : {
              mode: 'preview',
              role: 'guru',
              uid: 'preview-guru-1',
              email: 'guru.pratinjau@alazhar26.sch.id',
              fullName: teacherInput?.fullName || 'Drs. Ahmad Fauzi',
              nig: teacherInput?.nig || 'AZ26-001',
              subject: 'Matematika',
              gradeLevel: 'Kelas 8',
              homeroomClass: '8A',
            };

      setAuthError(null);
      setSession(userSession);
      setActiveNav(role === 'admin' ? 'dashboard' : 'ringkasan');
    },
    []
  );

  // Dukungan ?autostart=1 untuk langsung membuka antarmuka pratinjau
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const role = params.get('role') === 'admin' ? 'admin' : 'guru';
      enterPreview(role);
      setAuthChecking(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthChecking(false);
        return;
      }
      try {
        const email = (user.email || '').toLowerCase();
        const adminRole = await checkIsAdminUser(user.uid, email);
        const preferredRole = window.sessionStorage.getItem('smpia26_preferred_role');

        if (adminRole && preferredRole === 'admin') {
          await ensureAdminMemberDoc(user.uid, email, user.displayName || 'Admin Kurikulum', adminRole);
          const nextSession: UserSession = {
            mode: 'firebase',
            role: 'admin',
            adminRole,
            uid: user.uid,
            email,
            fullName: user.displayName || email,
          };
          setSession(nextSession);
          setActiveNav('dashboard');
          await loadFirebaseWorkspace(nextSession);
        } else {
          const profile = await fetchTeacherProfile(user.uid);
          if (profile) {
            const nextSession: UserSession = {
              mode: 'firebase',
              role: 'guru',
              uid: user.uid,
              email,
              fullName: profile.fullName,
              nig: profile.nig,
              subject: profile.subject,
              gradeLevel: profile.gradeLevel,
              homeroomClass: profile.homeroomClass,
            };
            setSession(nextSession);
            setActiveNav('ringkasan');
            await loadFirebaseWorkspace(nextSession);
          } else if (adminRole) {
            await ensureAdminMemberDoc(user.uid, email, user.displayName || 'Admin Kurikulum', adminRole);
            const nextSession: UserSession = {
              mode: 'firebase',
              role: 'admin',
              adminRole,
              uid: user.uid,
              email,
              fullName: user.displayName || email,
            };
            setSession(nextSession);
            setActiveNav('dashboard');
            await loadFirebaseWorkspace(nextSession);
          }
        }
      } catch (err) {
        console.error('Auth restore error:', err);
      } finally {
        setAuthChecking(false);
      }
    });

    return unsubscribe;
  }, [enterPreview, loadFirebaseWorkspace]);

  const handleTeacherGoogleLogin = async (payload: {
    fullName: string;
    nig: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      window.sessionStorage.setItem('smpia26_preferred_role', 'guru');
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const email = (user.email || '').toLowerCase();

      // Cocokkan dengan master direktori guru bila ada
      const rosterData = await fetchTeacherRoster(false).catch(() => []);
      const matched = matchesRosterIdentity(rosterData, payload.nig, payload.fullName);

      const savedProfile = await upsertTeacherProfile({
        uid: user.uid,
        email,
        fullName: matched?.fullName || payload.fullName,
        nig: matched?.nig || payload.nig,
        subject: matched?.subject || payload.subject,
        gradeLevel: matched?.gradeLevel || payload.gradeLevel,
        homeroomClass: matched?.homeroomClass || payload.homeroomClass,
      });

      const nextSession: UserSession = {
        mode: 'firebase',
        role: 'guru',
        uid: user.uid,
        email,
        fullName: savedProfile.fullName,
        nig: savedProfile.nig,
        subject: savedProfile.subject,
        gradeLevel: savedProfile.gradeLevel,
        homeroomClass: savedProfile.homeroomClass,
      };
      setSession(nextSession);
      setActiveNav('ringkasan');
      await loadFirebaseWorkspace(nextSession);
      showToast('Berhasil masuk ke Portal Guru.');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      window.sessionStorage.setItem('smpia26_preferred_role', 'admin');
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const email = (user.email || '').toLowerCase();
      const adminRole = await checkIsAdminUser(user.uid, email);

      if (!adminRole) {
        await signOut(auth);
        setAuthError(
          `Akun ${email} belum terdaftar sebagai Koordinator atau Staf Kurikulum. Hubungi Koordinator Bidang Kurikulum untuk mendaftarkan email Anda.`
        );
        return;
      }

      await ensureAdminMemberDoc(user.uid, email, user.displayName || 'Admin Kurikulum', adminRole);
      const nextSession: UserSession = {
        mode: 'firebase',
        role: 'admin',
        adminRole,
        uid: user.uid,
        email,
        fullName: user.displayName || email,
      };
      setSession(nextSession);
      setActiveNav('dashboard');
      await loadFirebaseWorkspace(nextSession);
      showToast('Berhasil masuk ke Dasbor Admin Kurikulum.');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (session?.mode === 'firebase') {
      await signOut(auth);
    }
    window.sessionStorage.removeItem('smpia26_preferred_role');
    setSession(null);
    setSubmissions([]);
    setRoster([]);
    setStaffList([]);
    setAuthError(null);
  };

  const handleSwitchPreviewRole = () => {
    if (!session || session.mode !== 'preview') return;
    if (session.role === 'guru') {
      setSession({
        mode: 'preview',
        role: 'admin',
        adminRole: 'koordinator',
        uid: 'preview-admin',
        email: BOOTSTRAPPED_ADMIN_EMAIL,
        fullName: 'Erna Resindra',
      });
      setActiveNav('dashboard');
    } else {
      setSession({
        mode: 'preview',
        role: 'guru',
        uid: 'preview-guru-1',
        email: 'guru.pratinjau@alazhar26.sch.id',
        fullName: 'Drs. Ahmad Fauzi',
        nig: 'AZ26-001',
        subject: 'Matematika',
        gradeLevel: 'Kelas 8',
        homeroomClass: '8A',
      });
      setActiveNav('ringkasan');
    }
  };

  // --- CRUD Handlers ---
  const handleSubmissionSave = async (payload: {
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
  }) => {
    if (!session) return;
    setSaving(true);
    try {
      if (session.mode === 'preview') {
        const now = new Date().toISOString();
        let nextSubs: Submission[];
        let nextFiles = { ...previewFiles };

        if (payload.editingId) {
          nextSubs = submissions.map((s) => {
            if (s.id !== payload.editingId) return s;
            const hasNewFile = payload.storageType === 'attachment' && Boolean(payload.filePayload);
            if (hasNewFile && payload.filePayload) {
              nextFiles[s.id] = { ...payload.filePayload, ownerUid: session.uid };
            }
            return {
              ...s,
              category: payload.category,
              title: payload.title,
              subject: payload.subject,
              gradeLevel: payload.gradeLevel,
              academicYear: payload.academicYear,
              semester: payload.semester,
              description: payload.description,
              storageType: payload.storageType,
              externalUrl: payload.externalUrl,
              fileName: hasNewFile ? payload.filePayload!.fileName : payload.storageType === 'attachment' ? s.fileName : '',
              fileSizeBytes: hasNewFile ? payload.filePayload!.fileSizeBytes : payload.storageType === 'attachment' ? s.fileSizeBytes : 0,
              mimeType: hasNewFile ? payload.filePayload!.mimeType : payload.storageType === 'attachment' ? s.mimeType : '',
              hasAttachment: hasNewFile || (payload.storageType === 'attachment' && s.hasAttachment),
              status: 'pending',
              updatedAtIso: now,
            };
          });
        } else {
          const id = `prv_${Date.now()}`;
          const hasFile = payload.storageType === 'attachment' && Boolean(payload.filePayload);
          if (hasFile && payload.filePayload) {
            nextFiles[id] = { ...payload.filePayload, ownerUid: session.uid };
          }
          const created: Submission = {
            id,
            ownerUid: session.uid,
            teacherNig: session.nig || 'AZ26-001',
            teacherName: session.fullName,
            subject: payload.subject,
            gradeLevel: payload.gradeLevel,
            academicYear: payload.academicYear,
            semester: payload.semester,
            category: payload.category,
            title: payload.title,
            description: payload.description,
            storageType: payload.storageType,
            externalUrl: payload.externalUrl,
            fileName: hasFile ? payload.filePayload!.fileName : '',
            fileSizeBytes: hasFile ? payload.filePayload!.fileSizeBytes : 0,
            mimeType: hasFile ? payload.filePayload!.mimeType : '',
            hasAttachment: hasFile,
            status: 'pending',
            reviewNote: '',
            reviewedByUid: '',
            reviewedByName: '',
            createdAtIso: now,
            updatedAtIso: now,
          };
          nextSubs = [created, ...submissions];
        }

        setSubmissions(nextSubs);
        setPreviewFiles(nextFiles);
        persistPreview({ submissions: nextSubs, fileMap: nextFiles });
        showToast(
          payload.editingId
            ? 'Dokumen berhasil diperbarui (mode pratinjau).'
            : 'Dokumen berhasil dikirim (mode pratinjau).'
        );
      } else {
        if (payload.editingId && editingSub) {
          await updateSubmissionByTeacher(payload.editingId, session.uid, {
            subject: payload.subject,
            gradeLevel: payload.gradeLevel,
            academicYear: payload.academicYear,
            semester: payload.semester,
            category: payload.category,
            title: payload.title,
            description: payload.description,
            storageType: payload.storageType,
            externalUrl: payload.externalUrl,
            existingFileName: editingSub.fileName,
            existingFileSizeBytes: editingSub.fileSizeBytes,
            existingMimeType: editingSub.mimeType,
            existingHasAttachment: editingSub.hasAttachment,
            newFilePayload: payload.filePayload,
          });
          showToast('Dokumen berhasil diperbarui dan diajukan ulang.');
        } else {
          await createSubmission({
            ownerUid: session.uid,
            teacherNig: session.nig || 'AZ26-000',
            teacherName: session.fullName,
            subject: payload.subject,
            gradeLevel: payload.gradeLevel,
            academicYear: payload.academicYear,
            semester: payload.semester,
            category: payload.category,
            title: payload.title,
            description: payload.description,
            storageType: payload.storageType,
            externalUrl: payload.externalUrl,
            filePayload: payload.filePayload,
          });
          showToast('Dokumen administrasi tersimpan ke Firebase.');
        }
        const refreshed = await fetchSubmissions({ isAdminUser: false, uid: session.uid });
        setSubmissions(refreshed);
      }

      setUploadOpen(false);
      setEditingSub(null);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSub || !session) return;
    setSaving(true);
    try {
      if (session.mode === 'preview') {
        const nextSubs = submissions.filter((s) => s.id !== deletingSub.id);
        setSubmissions(nextSubs);
        persistPreview({ submissions: nextSubs });
        showToast('Dokumen dihapus dari pratinjau.');
      } else {
        await deleteSubmissionRecord(deletingSub.id, deletingSub.hasAttachment);
        const refreshed = await fetchSubmissions({
          isAdminUser: session.role === 'admin',
          uid: session.uid,
        });
        setSubmissions(refreshed);
        showToast('Dokumen berhasil dihapus.');
      }
      setDeletingSub(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReview = async (payload: {
    submissionId: string;
    status: SubmissionStatus;
    reviewNote: string;
  }) => {
    if (!session) return;
    setSaving(true);
    try {
      if (session.mode === 'preview') {
        const now = new Date().toISOString();
        const nextSubs = submissions.map((s) =>
          s.id === payload.submissionId
            ? {
                ...s,
                status: payload.status,
                reviewNote: payload.reviewNote,
                reviewedByUid: session.uid,
                reviewedByName: session.fullName,
                reviewedAtIso: now,
                updatedAtIso: now,
              }
            : s
        );
        setSubmissions(nextSubs);
        persistPreview({ submissions: nextSubs });
        showToast('Hasil verifikasi disimpan (mode pratinjau).');
      } else {
        await reviewSubmissionByAdmin(payload.submissionId, {
          status: payload.status,
          reviewNote: payload.reviewNote,
          reviewerUid: session.uid,
          reviewerName: session.fullName,
        });
        const refreshed = await fetchSubmissions({ isAdminUser: true, uid: session.uid });
        setSubmissions(refreshed);
        showToast('Hasil verifikasi tersimpan ke Firebase.');
      }
      setReviewingSub(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadAttachment = async (sub: Submission) => {
    if (!session) return;
    if (session.mode === 'preview') {
      const file = previewFiles[sub.id];
      if (!file) {
        showToast('Berkas lampiran contoh tidak tersedia di mode pratinjau.');
        return;
      }
      triggerBase64Download(file);
      return;
    }
    const file = await fetchSubmissionFile(sub.id);
    if (!file) {
      showToast('Berkas lampiran tidak ditemukan.');
      return;
    }
    triggerBase64Download(file);
  };

  const handleUpdateProfile = async (payload: {
    fullName: string;
    nig: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
  }) => {
    if (!session) return;
    if (session.mode === 'preview') {
      setSession({ ...session, ...payload });
      showToast('Profil diperbarui (mode pratinjau).');
      return;
    }
    const updated = await upsertTeacherProfile({
      uid: session.uid,
      email: session.email,
      ...payload,
    });
    setSession({
      ...session,
      fullName: updated.fullName,
      nig: updated.nig,
      subject: updated.subject,
      gradeLevel: updated.gradeLevel,
      homeroomClass: updated.homeroomClass,
    });
    showToast('Profil guru tersimpan ke Firebase.');
  };

  const handleSaveRoster = async (entry: {
    nig: string;
    fullName: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
    active: boolean;
  }) => {
    if (!session) return;
    const id = nigToDocId(entry.nig);
    if (session.mode === 'preview') {
      const exists = roster.some((r) => r.id === id);
      const item: TeacherRosterEntry = {
        id,
        ...entry,
        updatedAtIso: new Date().toISOString(),
        updatedByUid: session.uid,
      };
      const nextRoster = exists
        ? roster.map((r) => (r.id === id ? item : r))
        : [...roster, item].sort((a, b) => a.fullName.localeCompare(b.fullName));
      setRoster(nextRoster);
      persistPreview({ roster: nextRoster });
      showToast('Data guru disimpan ke direktori pratinjau.');
      return;
    }
    await saveRosterEntry(entry, session.uid);
    const refreshed = await fetchTeacherRoster(true);
    setRoster(refreshed);
    showToast('Data guru tersimpan ke Firebase.');
  };

  const handleDeleteRoster = async (id: string) => {
    if (!session) return;
    if (session.mode === 'preview') {
      const nextRoster = roster.filter((r) => r.id !== id);
      setRoster(nextRoster);
      persistPreview({ roster: nextRoster });
      showToast('Guru dihapus dari direktori pratinjau.');
      return;
    }
    await deleteRosterEntry(id);
    const refreshed = await fetchTeacherRoster(true);
    setRoster(refreshed);
    showToast('Guru dihapus dari direktori.');
  };

  const handleSaveStaff = async (entry: { email: string; fullName: string; role: AdminRole }) => {
    if (!session) return;
    const id = emailToStaffKey(entry.email);
    if (session.mode === 'preview') {
      const exists = staffList.some((s) => s.id === id);
      const item: StaffInvite = {
        id,
        ...entry,
        addedByUid: session.uid,
        createdAtIso: new Date().toISOString(),
      };
      const nextStaff = exists
        ? staffList.map((s) => (s.id === id ? item : s))
        : [...staffList, item];
      setStaffList(nextStaff);
      persistPreview({ staffList: nextStaff });
      showToast('Izin staf ditambahkan (mode pratinjau).');
      return;
    }
    await saveStaffInvite(entry, session.uid);
    const refreshed = await fetchStaffAllowlist();
    setStaffList(refreshed);
    showToast('Izin staf tersimpan ke Firebase.');
  };

  const handleDeleteStaff = async (id: string) => {
    if (!session) return;
    if (session.mode === 'preview') {
      const nextStaff = staffList.filter((s) => s.id !== id);
      setStaffList(nextStaff);
      persistPreview({ staffList: nextStaff });
      showToast('Akses staf dicabut (mode pratinjau).');
      return;
    }
    await deleteStaffInvite(id);
    const refreshed = await fetchStaffAllowlist();
    setStaffList(refreshed);
    showToast('Akses staf dicabut.');
  };

  const handleSaveConfig = async (next: Omit<SemesterConfig, 'updatedAtIso' | 'updatedByUid'>) => {
    if (!session) return;
    const updated: SemesterConfig = {
      ...next,
      updatedAtIso: new Date().toISOString(),
      updatedByUid: session.uid,
    };
    if (session.mode === 'preview') {
      setConfig(updated);
      persistPreview({ config: updated });
      showToast('Pengaturan semester diperbarui (mode pratinjau).');
      return;
    }
    await saveSemesterConfig(next, session.uid);
    setConfig(updated);
    showToast('Pengaturan semester tersimpan ke Firebase.');
  };

  const teacherSubmissions = useMemo(() => {
    if (!session || session.role !== 'guru') return [];
    if (session.mode === 'preview') {
      const myNig = nigToDocId(session.nig || '');
      return submissions.filter(
        (s) => s.ownerUid === session.uid || nigToDocId(s.teacherNig) === myNig
      );
    }
    return submissions;
  }, [session, submissions]);

  const pendingBadgeCount = useMemo(
    () => submissions.filter((s) => s.status === 'pending').length,
    [submissions]
  );

  const navItems: NavItem[] = useMemo(() => {
    if (session?.role === 'admin') {
      return [
        { id: 'dashboard', label: 'Dasbor Pemantauan', icon: LayoutDashboard },
        { id: 'verifikasi', label: 'Verifikasi Dokumen', icon: CheckSquare, badgeCount: pendingBadgeCount },
        { id: 'direktori', label: 'Guru & Staf', icon: Users },
        { id: 'pengaturan', label: 'Pengaturan Periode', icon: Settings },
      ];
    }
    return [
      { id: 'ringkasan', label: 'Ringkasan', icon: FileSpreadsheet },
      { id: 'dokumen', label: 'Dokumen Saya', icon: FolderOpen },
      { id: 'profil', label: 'Profil Guru', icon: UserCircle },
    ];
  }, [session?.role, pendingBadgeCount]);

  const breadcrumbTitle = useMemo(() => {
    return navItems.find((item) => item.id === activeNav)?.label || 'Beranda';
  }, [navItems, activeNav]);

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7]">
        <div className="text-sm text-[#495952]">Memuat portal administrasi…</div>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginView
        loading={authLoading}
        authError={authError}
        onClearError={() => setAuthError(null)}
        onTeacherGoogleLogin={handleTeacherGoogleLogin}
        onAdminGoogleLogin={handleAdminGoogleLogin}
        onEnterPreview={enterPreview}
      />
    );
  }

  return (
    <>
      <AppShell
        session={session}
        config={config}
        navItems={navItems}
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        breadcrumbTitle={breadcrumbTitle}
        onLogout={() => void handleLogout()}
        onSwitchPreviewRole={session.mode === 'preview' ? handleSwitchPreviewRole : undefined}
        topBarAction={
          session.role === 'guru' ? (
            <button
              type="button"
              onClick={() => {
                setEditingSub(null);
                setUploadDefaultCat(undefined);
                setUploadOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E5A3E] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#0A4630]"
            >
              <Plus className="h-3.5 w-3.5" />
              Unggah Baru
            </button>
          ) : undefined
        }
      >
        {session.role === 'admin' ? (
          <AdminDashboard
            activeTab={activeNav}
            config={config}
            roster={roster}
            staffList={staffList}
            submissions={submissions}
            loading={dataLoading}
            onSelectReview={setReviewingSub}
            onDownloadAttachment={handleDownloadAttachment}
            onSaveRoster={handleSaveRoster}
            onDeleteRoster={handleDeleteRoster}
            onSaveStaff={handleSaveStaff}
            onDeleteStaff={handleDeleteStaff}
            onSaveConfig={handleSaveConfig}
            onNavigateTab={setActiveNav}
          />
        ) : (
          <TeacherWorkspace
            activeTab={activeNav}
            session={session}
            config={config}
            submissions={teacherSubmissions}
            loading={dataLoading}
            onOpenUpload={(cat) => {
              setEditingSub(null);
              setUploadDefaultCat(cat);
              setUploadOpen(true);
            }}
            onEditSubmission={(sub) => {
              setEditingSub(sub);
              setUploadDefaultCat(sub.category);
              setUploadOpen(true);
            }}
            onDeleteSubmission={setDeletingSub}
            onDownloadAttachment={handleDownloadAttachment}
            onUpdateProfile={handleUpdateProfile}
          />
        )}
      </AppShell>

      <SubmissionFormModal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false);
          setEditingSub(null);
        }}
        config={config}
        defaultSubject={session.subject || 'Matematika'}
        defaultGradeLevel={session.gradeLevel || 'Kelas 8'}
        defaultCategory={uploadDefaultCat}
        editingSubmission={editingSub}
        saving={saving}
        onSubmit={handleSubmissionSave}
      />

      <ReviewSubmissionDrawer
        submission={reviewingSub}
        onClose={() => setReviewingSub(null)}
        saving={saving}
        onSaveReview={handleSaveReview}
        onDownloadAttachment={handleDownloadAttachment}
      />

      {/* Dialog Konfirmasi Hapus */}
      {deletingSub && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
        >
          <button
            type="button"
            aria-label="Tutup dialog hapus"
            onClick={() => setDeletingSub(null)}
            className="absolute inset-0 bg-[#14231D]/45"
          />
          <div className="relative w-full max-w-md rounded-xl border border-[#DCE2DE] bg-white p-6">
            <h2 id="delete-title" className="font-display-serif text-lg font-semibold text-[#14231D]">
              Hapus Dokumen Administrasi?
            </h2>
            <p className="mt-2 text-sm text-[#495952]">
              Dokumen “{deletingSub.title}” akan dihapus secara permanen dari daftar pengumpulan.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingSub(null)}
                className="rounded-lg border border-[#DCE2DE] px-4 py-2 text-sm font-medium text-[#495952] hover:bg-[#F6F8F7]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-[#A8421B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8F3515] disabled:opacity-60"
              >
                {saving ? 'Menghapus…' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifikasi Ringkas */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 rounded-lg border border-[#0E5A3E]/20 bg-[#14231D] px-4 py-3 text-sm font-medium text-white shadow-md"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
