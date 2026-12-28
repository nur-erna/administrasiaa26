# Spesifikasi Keamanan Firestore — Administrasi Kurikulum SMP Islam Al Azhar 26

## 1. Data Invariants
1. **Identitas & Peran**: Pengguna non-admin hanya boleh membuat `teacher_profiles/{uid}` untuk UID miliknya sendiri dengan `role == "guru"`. Hak admin ditentukan oleh email koordinator terverifikasi (`ernaresindra31@gmail.com`), dokumen `/admins/{uid}`, atau undangan `/staff_allowlist/{staffKey}` (selalu memeriksa `email_verified == true`).
2. **Isolasi PII**: Email hanya disimpan pada `teacher_profiles/{uid}`, `admins/{uid}`, dan `staff_allowlist/{staffKey}` yang hanya dapat dibaca pemilik atau admin. `teacher_roster/{nigKey}` tidak menyimpan email, nomor telepon, atau alamat.
3. **Kepemilikan & Penguncian Status Akhir**: Dokumen `submissions/{submissionId}` hanya dapat dibuat oleh pemiliknya dengan `status == "pending"`. Setelah admin mengubah status menjadi `"approved"`, guru tidak dapat mengubah atau menghapus dokumen tersebut; hanya admin yang dapat membuka kembali/memperbarui.
4. **Integritas Lampiran**: `submission_files/{submissionId}` terpisah dari metadata `submissions` (batas base64 `<= 720000` karakter / ~500 KB) dan divalidasi melalui Master Gate `getAfter`/`get` terhadap dokumen induk `submissions/{submissionId}`.
5. **Integritas Waktu & Skema**: `createdAt` dan `updatedAt` wajib sama dengan `request.time`. Semua string dibatasi `.size()` dan semua ID path wajib lolos `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Payloads (Wajib Ditolak)
1. **Privilege Escalation**: Guru membuat `teacher_profiles/{uid}` dengan `{"role": "admin"}`.
2. **Email Spoofing**: Pengguna dengan `email: "ernaresindra31@gmail.com"` namun `email_verified: false` mencoba menulis `/config/semester`.
3. **Cross-Owner Spoofing**: Guru A membuat `submissions/{id}` dengan `ownerUid: "guruB_uid"`.
4. **Status Shortcutting**: Guru membuat `submissions/{id}` langsung dengan `status: "approved"`.
5. **Approved Tampering**: Guru mengubah atau menghapus `submissions/{id}` yang sudah berstatus `"approved"`.
6. **Shadow Field Injection**: Guru mengirim field tambahan `"isVerified": true` pada `submissions/{id}`.
7. **ID Poisoning**: Penyerang menulis dokumen dengan path ID 1.500 karakter atau mengandung karakter ilegal `$%`.
8. **Timestamp Forgery**: Guru mengirim `createdAt` mundur ke tahun 2020 bukan `serverTimestamp()`.
9. **PII Leak Scrape**: Guru A mencoba `list` atau `get` pada `teacher_profiles` milik Guru B.
10. **Oversized Payload**: Guru mengirim `title` sepanjang 10.000 karakter atau `dataBase64` sebesar 2 MB.
11. **Value Poisoning on Update**: Guru mengirim `fileSizeBytes: "bukan-angka"` pada field yang masuk whitelist update.
12. **Orphan Attachment**: Guru menulis `submission_files/{orphanId}` tanpa dokumen induk `submissions/{orphanId}` miliknya.
