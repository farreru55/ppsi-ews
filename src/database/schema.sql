-- ============================================================================
-- EWS (Early Warning System) Keterlambatan Kelulusan Mahasiswa
-- Schema Database Baru - 100% Selaras dengan Frontend & Proses Bisnis EWS
-- ============================================================================

-- 1. Program Studi
CREATE TABLE IF NOT EXISTS program_studi (
  prodi_id SERIAL PRIMARY KEY,
  kode_prodi VARCHAR(10) UNIQUE NOT NULL,
  nama_prodi VARCHAR(100) NOT NULL,
  fakultas VARCHAR(100)
);

-- 2. Roles
CREATE TABLE IF NOT EXISTS roles (
  role_id SMALLSERIAL PRIMARY KEY,
  nama_role VARCHAR(30) UNIQUE NOT NULL
);

ALTER TABLE roles DROP CONSTRAINT IF EXISTS roles_nama_role_check;

-- 3. Mahasiswa
CREATE TABLE IF NOT EXISTS mahasiswa (
  nim VARCHAR(15) PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  prodi_id INTEGER NOT NULL REFERENCES program_studi(prodi_id),
  angkatan INTEGER NOT NULL,
  semester INTEGER NOT NULL DEFAULT 8,
  sisa_masa_studi INTEGER NOT NULL DEFAULT 6,
  ipk NUMERIC(3,2) NOT NULL DEFAULT 3.00 CHECK (ipk >= 0 AND ipk <= 4),
  sks_lulus SMALLINT NOT NULL DEFAULT 120,
  jml_nilai_e SMALLINT NOT NULL DEFAULT 0,
  ket_nilai_e VARCHAR(150) DEFAULT 'Tidak ada nilai E',
  skor_toefl SMALLINT DEFAULT 450,
  poin_sskm INTEGER NOT NULL DEFAULT 100,
  status_ukt VARCHAR(15) NOT NULL DEFAULT 'LUNAS' CHECK (status_ukt IN ('LUNAS', 'MENUNGGAK')),
  memblokir_pendaftaran BOOLEAN NOT NULL DEFAULT FALSE,
  bebas_pustaka BOOLEAN NOT NULL DEFAULT FALSE,
  presensi_terendah SMALLINT NOT NULL DEFAULT 90,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  no_wa VARCHAR(20),
  email VARCHAR(100)
);

-- 4. Dosen
CREATE TABLE IF NOT EXISTS dosen (
  nidn VARCHAR(20) PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  prodi_id INTEGER NOT NULL REFERENCES program_studi(prodi_id),
  email VARCHAR(100),
  no_wa VARCHAR(20)
);

-- 5. Users
CREATE TABLE IF NOT EXISTS users (
  user_id BIGSERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nama VARCHAR(100) NOT NULL,
  nim VARCHAR(15) UNIQUE REFERENCES mahasiswa(nim),
  nidn VARCHAR(20) UNIQUE REFERENCES dosen(nidn),
  prodi_id INTEGER REFERENCES program_studi(prodi_id),
  is_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  last_login TIMESTAMP
);

-- 6. User Roles
CREATE TABLE IF NOT EXISTS user_roles (
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  role_id SMALLINT NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

DO $$
DECLARE
  old_role_id SMALLINT;
  replacement_role_id SMALLINT;
BEGIN
  SELECT role_id INTO old_role_id FROM roles WHERE nama_role = 'ADMIN';
  SELECT role_id INTO replacement_role_id FROM roles WHERE nama_role = 'SEKRETARIS_PIMPINAN';
  IF old_role_id IS NOT NULL AND replacement_role_id IS NOT NULL THEN
    INSERT INTO user_roles (user_id, role_id)
    SELECT user_id, replacement_role_id FROM user_roles WHERE role_id = old_role_id
    ON CONFLICT DO NOTHING;
    DELETE FROM user_roles WHERE role_id = old_role_id;
    DELETE FROM roles WHERE role_id = old_role_id;
  ELSIF old_role_id IS NOT NULL THEN
    UPDATE roles SET nama_role = 'SEKRETARIS_PIMPINAN' WHERE role_id = old_role_id;
  END IF;

  SELECT role_id INTO old_role_id FROM roles WHERE nama_role = 'KOORD_TA';
  SELECT role_id INTO replacement_role_id FROM roles WHERE nama_role = 'KAPRODI';
  IF old_role_id IS NOT NULL AND replacement_role_id IS NOT NULL THEN
    INSERT INTO user_roles (user_id, role_id)
    SELECT user_id, replacement_role_id FROM user_roles WHERE role_id = old_role_id
    ON CONFLICT DO NOTHING;
    DELETE FROM user_roles WHERE role_id = old_role_id;
    DELETE FROM roles WHERE role_id = old_role_id;
  ELSIF old_role_id IS NOT NULL THEN
    UPDATE roles SET nama_role = 'KAPRODI' WHERE role_id = old_role_id;
  END IF;
END $$;
ALTER TABLE roles ADD CONSTRAINT roles_nama_role_check
  CHECK (nama_role IN ('MAHASISWA', 'DOSEN_WALI', 'DOSBING_TA', 'KAPRODI', 'SEKRETARIS_PIMPINAN'));

-- 7. Relasi Bimbingan
CREATE TABLE IF NOT EXISTS relasi_bimbingan (
  relasi_id BIGSERIAL PRIMARY KEY,
  nim VARCHAR(15) NOT NULL REFERENCES mahasiswa(nim),
  nidn VARCHAR(20) NOT NULL REFERENCES dosen(nidn),
  jenis VARCHAR(15) NOT NULL CHECK (jenis IN ('DOSEN_WALI', 'DOSBING_TA')),
  is_aktif BOOLEAN NOT NULL DEFAULT TRUE
);

WITH duplicate_active_relations AS (
  SELECT relasi_id,
         ROW_NUMBER() OVER (PARTITION BY nim, nidn, jenis ORDER BY relasi_id) AS row_number
  FROM relasi_bimbingan
  WHERE is_aktif = TRUE
)
DELETE FROM relasi_bimbingan rb
USING duplicate_active_relations duplicate
WHERE rb.relasi_id = duplicate.relasi_id AND duplicate.row_number > 1;

-- 8. Tugas Akhir
CREATE TABLE IF NOT EXISTS tugas_akhir (
  ta_id BIGSERIAL PRIMARY KEY,
  nim VARCHAR(15) UNIQUE NOT NULL REFERENCES mahasiswa(nim),
  judul VARCHAR(255) NOT NULL,
  jml_perpanjangan SMALLINT NOT NULL DEFAULT 0,
  bimbingan_terverifikasi SMALLINT NOT NULL DEFAULT 0,
  bimbingan_minimal SMALLINT NOT NULL DEFAULT 8,
  hari_tanpa_bimbingan INTEGER NOT NULL DEFAULT 0
);

-- 9. TA Milestone (6 tahap sesuai frontend: Proposal, Sempro, Bimbingan, Semhas, Sidang, Yudisium)
CREATE TABLE IF NOT EXISTS ta_milestone (
  milestone_id BIGSERIAL PRIMARY KEY,
  ta_id BIGINT NOT NULL REFERENCES tugas_akhir(ta_id) ON DELETE CASCADE,
  urutan SMALLINT NOT NULL,
  tahap VARCHAR(30) NOT NULL,
  status VARCHAR(15) NOT NULL CHECK (status IN ('SELESAI', 'AKTIF', 'MENUNGGU')),
  durasi VARCHAR(30) DEFAULT '-',
  keterangan VARCHAR(255) DEFAULT '-',
  UNIQUE (ta_id, urutan)
);

-- 10. Scan Run
CREATE TABLE IF NOT EXISTS scan_run (
  scan_id BIGSERIAL PRIMARY KEY,
  jenis VARCHAR(15) NOT NULL DEFAULT 'MANUAL' CHECK (jenis IN ('TENGAH', 'AKHIR', 'ULANG', 'MANUAL')),
  waktu_mulai TIMESTAMP NOT NULL DEFAULT NOW(),
  waktu_selesai TIMESTAMP,
  status VARCHAR(15) NOT NULL DEFAULT 'SELESAI' CHECK (status IN ('BERJALAN', 'SELESAI', 'GAGAL')),
  jml_mahasiswa INTEGER NOT NULL DEFAULT 0
);

-- 11. Risk Score
CREATE TABLE IF NOT EXISTS risk_score (
  risk_id BIGSERIAL PRIMARY KEY,
  scan_id BIGINT NOT NULL REFERENCES scan_run(scan_id),
  nim VARCHAR(15) NOT NULL REFERENCES mahasiswa(nim),
  skor_ta NUMERIC(5,2) NOT NULL DEFAULT 0,
  skor_akademik NUMERIC(5,2) NOT NULL DEFAULT 0,
  skor_sskm NUMERIC(5,2) NOT NULL DEFAULT 0,
  skor_keuangan NUMERIC(5,2) NOT NULL DEFAULT 0,
  skor_total NUMERIC(5,2) NOT NULL CHECK (skor_total >= 0 AND skor_total <= 100),
  perubahan_skor NUMERIC(5,2) NOT NULL DEFAULT 0,
  status VARCHAR(10) NOT NULL CHECK (status IN ('HIJAU', 'KUNING', 'MERAH')),
  pemicu_utama VARCHAR(255) DEFAULT 'Terpantau aman',
  detail_pilar JSONB,
  tgl_hitung TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (scan_id, nim)
);

-- 12. Notification delivery log
CREATE TABLE IF NOT EXISTS notification_log (
  notif_id BIGSERIAL PRIMARY KEY,
  risk_id BIGINT NOT NULL REFERENCES risk_score(risk_id),
  penerima_user_id BIGINT NOT NULL REFERENCES users(user_id),
  kanal VARCHAR(15) NOT NULL CHECK (kanal IN ('WHATSAPP', 'EMAIL')),
  isi_pesan TEXT NOT NULL,
  waktu_kirim TIMESTAMP NOT NULL DEFAULT NOW(),
  status_kirim VARCHAR(30) NOT NULL CHECK (status_kirim IN ('TERKIRIM', 'GAGAL', 'FALLBACK_EMAIL_SENT')),
  jml_percobaan SMALLINT NOT NULL DEFAULT 0
);

-- 13. Action Plan
CREATE TABLE IF NOT EXISTS action_plan (
  plan_id BIGSERIAL PRIMARY KEY,
  nim VARCHAR(15) NOT NULL REFERENCES mahasiswa(nim),
  judul VARCHAR(150) NOT NULL,
  deskripsi TEXT NOT NULL,
  tag VARCHAR(50) NOT NULL DEFAULT 'Segera',
  tag_type VARCHAR(15) NOT NULL DEFAULT 'warning' CHECK (tag_type IN ('danger', 'warning', 'success')),
  selesai BOOLEAN NOT NULL DEFAULT FALSE,
  tgl_dibuat TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 13. Counseling Log
CREATE TABLE IF NOT EXISTS counseling_log (
  konseling_id BIGSERIAL PRIMARY KEY,
  nim VARCHAR(15) NOT NULL REFERENCES mahasiswa(nim),
  nidn VARCHAR(20) NOT NULL REFERENCES dosen(nidn),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  target DATE,
  kendala TEXT NOT NULL,
  rekomendasi TEXT NOT NULL,
  jenis_konseling VARCHAR(20) NOT NULL DEFAULT 'AKADEMIK' CHECK (jenis_konseling IN ('AKADEMIK', 'TA')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE counseling_log
  ADD COLUMN IF NOT EXISTS jenis_konseling VARCHAR(20) NOT NULL DEFAULT 'AKADEMIK';
ALTER TABLE counseling_log DROP CONSTRAINT IF EXISTS counseling_log_jenis_konseling_check;
ALTER TABLE counseling_log ADD CONSTRAINT counseling_log_jenis_konseling_check
  CHECK (jenis_konseling IN ('AKADEMIK', 'TA'));

CREATE TABLE IF NOT EXISTS bimbingan_log (
  bimbingan_id BIGSERIAL PRIMARY KEY,
  ta_id BIGINT NOT NULL REFERENCES tugas_akhir(ta_id),
  nidn VARCHAR(20) NOT NULL REFERENCES dosen(nidn),
  tgl_bimbingan DATE NOT NULL,
  jam_mulai TIME,
  jam_selesai TIME,
  topik VARCHAR(255) NOT NULL,
  catatan TEXT,
  milestone_diperbarui BOOLEAN,
  tahap_milestone VARCHAR(30),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
ALTER TABLE bimbingan_log
  ADD COLUMN IF NOT EXISTS jam_mulai TIME,
  ADD COLUMN IF NOT EXISTS jam_selesai TIME,
  ADD COLUMN IF NOT EXISTS milestone_diperbarui BOOLEAN,
  ADD COLUMN IF NOT EXISTS tahap_milestone VARCHAR(30);

-- 14. Escalations
CREATE TABLE IF NOT EXISTS escalations (
  esc_id BIGSERIAL PRIMARY KEY,
  nim VARCHAR(15) NOT NULL REFERENCES mahasiswa(nim),
  hari INTEGER NOT NULL DEFAULT 0,
  pemicu VARCHAR(255) NOT NULL,
  keterangan VARCHAR(255) NOT NULL,
  ditindaklanjuti BOOLEAN NOT NULL DEFAULT FALSE,
  catatan_kaprodi TEXT DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP
);

-- 15. Config Rule
CREATE TABLE IF NOT EXISTS config_rule (
  config_id SERIAL PRIMARY KEY,
  parameter VARCHAR(50) UNIQUE NOT NULL,
  nilai NUMERIC(8,2) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 16. Audit Log
CREATE TABLE IF NOT EXISTS audit_log (
  audit_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id),
  username VARCHAR(50) DEFAULT 'Sistem',
  kategori VARCHAR(30) NOT NULL DEFAULT 'Sistem',
  aktivitas TEXT NOT NULL,
  kanal VARCHAR(50) DEFAULT 'Sistem',
  status VARCHAR(30) DEFAULT 'Berhasil',
  badge_type VARCHAR(15) DEFAULT 'success' CHECK (badge_type IN ('success', 'warning', 'danger')),
  waktu TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_risk_nim_tgl ON risk_score (nim, tgl_hitung DESC);
CREATE INDEX IF NOT EXISTS idx_relasi_nidn ON relasi_bimbingan (nidn) WHERE is_aktif = TRUE;
CREATE INDEX IF NOT EXISTS idx_relasi_nidn_jenis ON relasi_bimbingan (nidn, jenis, nim) WHERE is_aktif = TRUE;
CREATE UNIQUE INDEX IF NOT EXISTS idx_relasi_bimbingan_active_unique
  ON relasi_bimbingan (nim, nidn, jenis) WHERE is_aktif = TRUE;
CREATE INDEX IF NOT EXISTS idx_counseling_nidn_tanggal ON counseling_log (nidn, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_bimbingan_ta_tanggal ON bimbingan_log (ta_id, tgl_bimbingan DESC);
CREATE INDEX IF NOT EXISTS idx_audit_waktu ON audit_log (waktu DESC);

CREATE OR REPLACE FUNCTION prevent_ews_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS counseling_log_append_only ON counseling_log;
CREATE TRIGGER counseling_log_append_only
  BEFORE UPDATE OR DELETE ON counseling_log
  FOR EACH ROW EXECUTE FUNCTION prevent_ews_log_mutation();

DROP TRIGGER IF EXISTS bimbingan_log_append_only ON bimbingan_log;
CREATE TRIGGER bimbingan_log_append_only
  BEFORE UPDATE OR DELETE ON bimbingan_log
  FOR EACH ROW EXECUTE FUNCTION prevent_ews_log_mutation();

DROP TRIGGER IF EXISTS audit_log_append_only ON audit_log;
CREATE TRIGGER audit_log_append_only
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION prevent_ews_log_mutation();
