import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_SEMESTER_CONFIG,
  VALIDATION_LIMITS,
} from '../config/constants';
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
  TeacherProfile,
  TeacherRosterEntry,
} from '../types';
import { emailToStaffKey, nigToDocId } from '../utils/curriculum';

function timestampToIso(val: unknown): string | undefined {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return undefined;
}

function makeSubmissionId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `adm_${Date.now()}_${rand}`;
}

export async function checkIsAdminUser(uid: string, email: string): Promise<AdminRole | null> {
  const normalized = email.trim().toLowerCase();
  if (normalized === BOOTSTRAPPED_ADMIN_EMAIL) {
    return 'koordinator';
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      return data.role === 'koordinator' ? 'koordinator' : 'staf';
    }
  } catch {
    // lanjut periksa allowlist email
  }

  if (normalized) {
    const staffKey = emailToStaffKey(normalized);
    try {
      const inviteSnap = await getDoc(doc(db, 'staff_allowlist', staffKey));
      if (inviteSnap.exists()) {
        const data = inviteSnap.data();
        return data.role === 'koordinator' ? 'koordinator' : 'staf';
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function ensureAdminMemberDoc(
  uid: string,
  email: string,
  fullName: string,
  role: AdminRole
): Promise<void> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (snap.exists()) return;
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: email.trim().toLowerCase().slice(0, VALIDATION_LIMITS.EMAIL_MAX),
      fullName: (fullName.trim() || email.split('@')[0] || 'Admin Kurikulum').slice(
        0,
        VALIDATION_LIMITS.NAME_MAX
      ),
      role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSemesterConfig(): Promise<SemesterConfig> {
  const path = 'config/semester';
  try {
    const snap = await getDoc(doc(db, 'config', 'semester'));
    if (!snap.exists()) return DEFAULT_SEMESTER_CONFIG;
    const data = snap.data();
    return {
      academicYear: String(data.academicYear || DEFAULT_SEMESTER_CONFIG.academicYear),
      semester: data.semester === 'Genap' ? 'Genap' : 'Ganjil',
      deadlineIso: String(data.deadlineIso || DEFAULT_SEMESTER_CONFIG.deadlineIso),
      announcement: String(data.announcement || ''),
      requiredCategories: Array.isArray(data.requiredCategories)
        ? (data.requiredCategories as DocCategory[])
        : DEFAULT_SEMESTER_CONFIG.requiredCategories,
      updatedAtIso: timestampToIso(data.updatedAt),
      updatedByUid: String(data.updatedByUid || 'system'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSemesterConfig(
  config: Omit<SemesterConfig, 'updatedAtIso' | 'updatedByUid'>,
  uid: string
): Promise<void> {
  const path = 'config/semester';
  try {
    await setDoc(doc(db, 'config', 'semester'), {
      academicYear: config.academicYear.trim().slice(0, VALIDATION_LIMITS.ACADEMIC_YEAR_MAX),
      semester: config.semester,
      deadlineIso: config.deadlineIso.trim().slice(0, 32),
      announcement: config.announcement.trim().slice(0, VALIDATION_LIMITS.ANNOUNCEMENT_MAX),
      requiredCategories: config.requiredCategories.slice(0, 12),
      updatedAt: serverTimestamp(),
      updatedByUid: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTeacherProfile(uid: string): Promise<TeacherProfile | null> {
  const path = `teacher_profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'teacher_profiles', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      email: String(d.email),
      fullName: String(d.fullName),
      nig: String(d.nig),
      subject: String(d.subject),
      gradeLevel: d.gradeLevel as GradeLevel,
      homeroomClass: String(d.homeroomClass || ''),
      role: 'guru',
      createdAtIso: timestampToIso(d.createdAt),
      updatedAtIso: timestampToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertTeacherProfile(input: {
  uid: string;
  email: string;
  fullName: string;
  nig: string;
  subject: string;
  gradeLevel: GradeLevel;
  homeroomClass: string;
}): Promise<TeacherProfile> {
  const path = `teacher_profiles/${input.uid}`;
  const clean = {
    fullName: input.fullName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
    nig: input.nig.trim().toUpperCase().slice(0, VALIDATION_LIMITS.NIG_MAX),
    subject: input.subject.trim().slice(0, VALIDATION_LIMITS.SUBJECT_MAX),
    gradeLevel: input.gradeLevel,
    homeroomClass: input.homeroomClass.trim().slice(0, VALIDATION_LIMITS.HOMEROOM_MAX),
  };

  try {
    const ref = doc(db, 'teacher_profiles', input.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: input.uid,
        email: input.email.trim().toLowerCase().slice(0, VALIDATION_LIMITS.EMAIL_MAX),
        ...clean,
        role: 'guru',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      uid: input.uid,
      email: input.email.trim().toLowerCase(),
      ...clean,
      role: 'guru',
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTeacherRoster(isAdminUser: boolean): Promise<TeacherRosterEntry[]> {
  const path = 'teacher_roster';
  try {
    const q = isAdminUser
      ? query(collection(db, path), orderBy('fullName'), limit(200))
      : query(collection(db, path), where('active', '==', true), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        nig: String(d.nig),
        fullName: String(d.fullName),
        subject: String(d.subject),
        gradeLevel: d.gradeLevel as GradeLevel,
        homeroomClass: String(d.homeroomClass || ''),
        active: Boolean(d.active),
        updatedAtIso: timestampToIso(d.updatedAt),
        updatedByUid: String(d.updatedByUid || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRosterEntry(
  input: {
    nig: string;
    fullName: string;
    subject: string;
    gradeLevel: GradeLevel;
    homeroomClass: string;
    active: boolean;
  },
  adminUid: string
): Promise<void> {
  const id = nigToDocId(input.nig);
  const path = `teacher_roster/${id}`;
  try {
    const ref = doc(db, 'teacher_roster', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        fullName: input.fullName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
        subject: input.subject.trim().slice(0, VALIDATION_LIMITS.SUBJECT_MAX),
        gradeLevel: input.gradeLevel,
        homeroomClass: input.homeroomClass.trim().slice(0, VALIDATION_LIMITS.HOMEROOM_MAX),
        active: input.active,
        updatedAt: serverTimestamp(),
        updatedByUid: adminUid,
      });
    } else {
      await setDoc(ref, {
        nig: input.nig.trim().toUpperCase().slice(0, VALIDATION_LIMITS.NIG_MAX),
        fullName: input.fullName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
        subject: input.subject.trim().slice(0, VALIDATION_LIMITS.SUBJECT_MAX),
        gradeLevel: input.gradeLevel,
        homeroomClass: input.homeroomClass.trim().slice(0, VALIDATION_LIMITS.HOMEROOM_MAX),
        active: input.active,
        updatedAt: serverTimestamp(),
        updatedByUid: adminUid,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRosterEntry(id: string): Promise<void> {
  const path = `teacher_roster/${id}`;
  try {
    await deleteDoc(doc(db, 'teacher_roster', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStaffAllowlist(): Promise<StaffInvite[]> {
  const path = 'staff_allowlist';
  try {
    const q = query(collection(db, path), orderBy('fullName'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        email: String(d.email),
        fullName: String(d.fullName),
        role: d.role === 'koordinator' ? 'koordinator' : 'staf',
        addedByUid: String(d.addedByUid || ''),
        createdAtIso: timestampToIso(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStaffInvite(
  input: { email: string; fullName: string; role: AdminRole },
  adminUid: string
): Promise<void> {
  const cleanEmail = input.email.trim().toLowerCase().slice(0, VALIDATION_LIMITS.EMAIL_MAX);
  const id = emailToStaffKey(cleanEmail);
  const path = `staff_allowlist/${id}`;
  try {
    const ref = doc(db, 'staff_allowlist', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        fullName: input.fullName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
        role: input.role,
      });
    } else {
      await setDoc(ref, {
        email: cleanEmail,
        fullName: input.fullName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
        role: input.role,
        addedByUid: adminUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffInvite(id: string): Promise<void> {
  const path = `staff_allowlist/${id}`;
  try {
    await deleteDoc(doc(db, 'staff_allowlist', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapSubmissionDoc(id: string, d: Record<string, unknown>): Submission {
  return {
    id,
    ownerUid: String(d.ownerUid || ''),
    teacherNig: String(d.teacherNig || ''),
    teacherName: String(d.teacherName || ''),
    subject: String(d.subject || ''),
    gradeLevel: d.gradeLevel as GradeLevel,
    academicYear: String(d.academicYear || ''),
    semester: d.semester === 'Genap' ? 'Genap' : 'Ganjil',
    category: d.category as DocCategory,
    title: String(d.title || ''),
    description: String(d.description || ''),
    storageType: d.storageType === 'attachment' ? 'attachment' : 'link',
    externalUrl: String(d.externalUrl || ''),
    fileName: String(d.fileName || ''),
    fileSizeBytes: Number(d.fileSizeBytes || 0),
    mimeType: String(d.mimeType || ''),
    hasAttachment: Boolean(d.hasAttachment),
    status: (d.status === 'approved' || d.status === 'revision' ? d.status : 'pending') as SubmissionStatus,
    reviewNote: String(d.reviewNote || ''),
    reviewedByUid: String(d.reviewedByUid || ''),
    reviewedByName: String(d.reviewedByName || ''),
    reviewedAtIso: timestampToIso(d.reviewedAt),
    createdAtIso: timestampToIso(d.createdAt),
    updatedAtIso: timestampToIso(d.updatedAt),
  };
}

export async function fetchSubmissions(params: {
  isAdminUser: boolean;
  uid: string;
}): Promise<Submission[]> {
  const path = 'submissions';
  try {
    const q = params.isAdminUser
      ? query(collection(db, path), orderBy('updatedAt', 'desc'), limit(250))
      : query(
          collection(db, path),
          where('ownerUid', '==', params.uid),
          orderBy('updatedAt', 'desc'),
          limit(100)
        );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapSubmissionDoc(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSubmission(input: {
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
  filePayload?: Omit<SubmissionFilePayload, 'ownerUid'> | null;
}): Promise<string> {
  const id = makeSubmissionId();
  const path = `submissions/${id}`;
  try {
    const batch = writeBatch(db);
    const subRef = doc(db, 'submissions', id);

    const hasAttachment = input.storageType === 'attachment' && Boolean(input.filePayload);

    batch.set(subRef, {
      ownerUid: input.ownerUid,
      teacherNig: input.teacherNig.trim().toUpperCase().slice(0, VALIDATION_LIMITS.NIG_MAX),
      teacherName: input.teacherName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
      subject: input.subject.trim().slice(0, VALIDATION_LIMITS.SUBJECT_MAX),
      gradeLevel: input.gradeLevel,
      academicYear: input.academicYear.trim().slice(0, VALIDATION_LIMITS.ACADEMIC_YEAR_MAX),
      semester: input.semester,
      category: input.category,
      title: input.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
      description: input.description.trim().slice(0, VALIDATION_LIMITS.DESCRIPTION_MAX),
      storageType: input.storageType,
      externalUrl:
        input.storageType === 'link' ? input.externalUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX) : '',
      fileName: hasAttachment
        ? (input.filePayload?.fileName || '').slice(0, VALIDATION_LIMITS.FILE_NAME_MAX)
        : '',
      fileSizeBytes: hasAttachment ? input.filePayload?.fileSizeBytes || 0 : 0,
      mimeType: hasAttachment ? (input.filePayload?.mimeType || '').slice(0, 120) : '',
      hasAttachment,
      status: 'pending',
      reviewNote: '',
      reviewedByUid: '',
      reviewedByName: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (hasAttachment && input.filePayload) {
      const fileRef = doc(db, 'submission_files', id);
      batch.set(fileRef, {
        ownerUid: input.ownerUid,
        fileName: input.filePayload.fileName.slice(0, VALIDATION_LIMITS.FILE_NAME_MAX),
        mimeType: input.filePayload.mimeType.slice(0, 120),
        fileSizeBytes: input.filePayload.fileSizeBytes,
        dataBase64: input.filePayload.dataBase64.slice(0, VALIDATION_LIMITS.BASE64_MAX),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubmissionByTeacher(
  submissionId: string,
  ownerUid: string,
  input: {
    subject: string;
    gradeLevel: GradeLevel;
    academicYear: string;
    semester: SemesterType;
    category: DocCategory;
    title: string;
    description: string;
    storageType: StorageType;
    externalUrl: string;
    existingFileName: string;
    existingFileSizeBytes: number;
    existingMimeType: string;
    existingHasAttachment: boolean;
    newFilePayload?: Omit<SubmissionFilePayload, 'ownerUid'> | null;
  }
): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    const batch = writeBatch(db);
    const subRef = doc(db, 'submissions', submissionId);

    const isAttachment = input.storageType === 'attachment';
    const hasNewFile = isAttachment && Boolean(input.newFilePayload);

    batch.update(subRef, {
      subject: input.subject.trim().slice(0, VALIDATION_LIMITS.SUBJECT_MAX),
      gradeLevel: input.gradeLevel,
      academicYear: input.academicYear.trim().slice(0, VALIDATION_LIMITS.ACADEMIC_YEAR_MAX),
      semester: input.semester,
      category: input.category,
      title: input.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
      description: input.description.trim().slice(0, VALIDATION_LIMITS.DESCRIPTION_MAX),
      storageType: input.storageType,
      externalUrl: isAttachment ? '' : input.externalUrl.trim().slice(0, VALIDATION_LIMITS.URL_MAX),
      fileName: hasNewFile
        ? input.newFilePayload!.fileName.slice(0, VALIDATION_LIMITS.FILE_NAME_MAX)
        : isAttachment
          ? input.existingFileName
          : '',
      fileSizeBytes: hasNewFile
        ? input.newFilePayload!.fileSizeBytes
        : isAttachment
          ? input.existingFileSizeBytes
          : 0,
      mimeType: hasNewFile
        ? input.newFilePayload!.mimeType.slice(0, 120)
        : isAttachment
          ? input.existingMimeType
          : '',
      hasAttachment: hasNewFile || (isAttachment && input.existingHasAttachment),
      status: 'pending',
      updatedAt: serverTimestamp(),
    });

    if (hasNewFile && input.newFilePayload) {
      const fileRef = doc(db, 'submission_files', submissionId);
      const fileSnap = await getDoc(fileRef);
      if (fileSnap.exists()) {
        batch.update(fileRef, {
          fileName: input.newFilePayload.fileName.slice(0, VALIDATION_LIMITS.FILE_NAME_MAX),
          mimeType: input.newFilePayload.mimeType.slice(0, 120),
          fileSizeBytes: input.newFilePayload.fileSizeBytes,
          dataBase64: input.newFilePayload.dataBase64.slice(0, VALIDATION_LIMITS.BASE64_MAX),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(fileRef, {
          ownerUid,
          fileName: input.newFilePayload.fileName.slice(0, VALIDATION_LIMITS.FILE_NAME_MAX),
          mimeType: input.newFilePayload.mimeType.slice(0, 120),
          fileSizeBytes: input.newFilePayload.fileSizeBytes,
          dataBase64: input.newFilePayload.dataBase64.slice(0, VALIDATION_LIMITS.BASE64_MAX),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewSubmissionByAdmin(
  submissionId: string,
  input: {
    status: SubmissionStatus;
    reviewNote: string;
    reviewerUid: string;
    reviewerName: string;
  }
): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'submissions', submissionId), {
      status: input.status,
      reviewNote: input.reviewNote.trim().slice(0, VALIDATION_LIMITS.REVIEW_NOTE_MAX),
      reviewedByUid: input.reviewerUid,
      reviewedByName: input.reviewerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubmissionRecord(submissionId: string, hasAttachment: boolean): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'submissions', submissionId));
    if (hasAttachment) {
      batch.delete(doc(db, 'submission_files', submissionId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSubmissionFile(submissionId: string): Promise<SubmissionFilePayload | null> {
  const path = `submission_files/${submissionId}`;
  try {
    const snap = await getDoc(doc(db, 'submission_files', submissionId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ownerUid: String(d.ownerUid),
      fileName: String(d.fileName),
      mimeType: String(d.mimeType),
      fileSizeBytes: Number(d.fileSizeBytes),
      dataBase64: String(d.dataBase64),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
