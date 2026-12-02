"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AcademicService = void 0;
const database_1 = require("../../config/database");
class AcademicService {
    static async getAcademicSummary(nim) {
        const configRes = await (0, database_1.query)(`SELECT cr.parameter, cr.nilai
       FROM config_rule cr
       JOIN mahasiswa m ON cr.prodi_id = m.prodi_id OR cr.prodi_id IS NULL
       WHERE m.nim = $1 AND cr.is_aktif = true
         AND cr.parameter IN ('TOEFL_MIN', 'PRESENSI_MIN', 'ALPHA_MAKS')
       ORDER BY cr.prodi_id NULLS LAST`, [nim]);
        const config = new Map();
        for (const row of configRes.rows) {
            if (!config.has(row.parameter))
                config.set(row.parameter, Number(row.nilai));
        }
        // 1. Snapshot akademik
        const akadRes = await (0, database_1.query)(`SELECT sks_lulus, ipk, jml_nilai_d, jml_nilai_e, skor_toefl, sisa_masa_studi, scan_id
       FROM snapshot_mahasiswa
       WHERE nim = $1
       ORDER BY snapshot_id DESC LIMIT 1`, [nim]);
        const snapshot = akadRes.rows[0] || null;
        // 2. Presensi perkuliahan semester berjalan
        const presensiRes = await (0, database_1.query)(`SELECT pm.presensi_id, pm.kode_mk, mk.nama_mk, pm.jml_pertemuan, pm.jml_hadir,
              (jml_pertemuan - jml_hadir) as jml_alpha,
              ROUND((jml_hadir::numeric / NULLIF(jml_pertemuan, 0) * 100), 2) as persentase
       FROM presensi_matkul pm
       JOIN mata_kuliah mk ON mk.kode_mk = pm.kode_mk
       JOIN snapshot_mahasiswa sm ON sm.scan_id = pm.scan_id AND sm.nim = pm.nim
       WHERE pm.nim = $1
         AND sm.snapshot_id = (
           SELECT MAX(snapshot_id) FROM snapshot_mahasiswa WHERE nim = $1
         )
       ORDER BY pm.kode_mk ASC`, [nim]);
        const courses = presensiRes.rows.map((row) => {
            const persentase = row.persentase == null ? null : Number(row.persentase);
            const alpha = parseInt(row.jml_alpha || '0', 10);
            const minimumPresensi = config.get('PRESENSI_MIN');
            const maximumAlpha = config.get('ALPHA_MAKS');
            const isWarning = persentase == null || minimumPresensi == null || maximumAlpha == null
                ? null
                : persentase < minimumPresensi || alpha > maximumAlpha;
            let warningReason = null;
            if (persentase == null) {
                warningReason = 'Data presensi tidak lengkap';
            }
            else if (minimumPresensi == null || maximumAlpha == null) {
                warningReason = 'Ambang presensi belum dikonfigurasi';
            }
            else if (isWarning) {
                warningReason = persentase < minimumPresensi
                    ? `Presensi di bawah batas ${minimumPresensi}%`
                    : `Ketidakhadiran melebihi batas ${maximumAlpha} kali pertemuan`;
            }
            return {
                presensiId: row.presensi_id,
                kodeMk: row.kode_mk,
                namaMk: row.nama_mk,
                jmlPertemuan: row.jml_pertemuan,
                jmlHadir: row.jml_hadir,
                jmlAlpha: alpha,
                persentase,
                isWarning,
                warningReason,
            };
        });
        // 3. Status Bebas Pustaka dari TA
        const taRes = await (0, database_1.query)(`SELECT tgl_bebas_pustaka FROM tugas_akhir WHERE nim = $1 ORDER BY ta_id DESC LIMIT 1`, [nim]);
        const bebasPustaka = taRes.rows.length ? Boolean(taRes.rows[0].tgl_bebas_pustaka) : null;
        // 4. Status Modul Smart Laboratory
        const labRes = await (0, database_1.query)(`SELECT pp.kode_praktikum, pp.status_lulus, pp.jml_penggunaan_lab
       FROM progres_praktikum pp
       JOIN snapshot_mahasiswa sm ON sm.scan_id = pp.scan_id AND sm.nim = pp.nim
       WHERE pp.nim = $1
         AND sm.snapshot_id = (
           SELECT MAX(snapshot_id) FROM snapshot_mahasiswa WHERE nim = $1
         )`, [nim]);
        const praktikumList = labRes.rows;
        const allLabPassed = praktikumList.length && praktikumList.every((item) => item.status_lulus != null)
            ? praktikumList.every((item) => item.status_lulus === true)
            : null;
        // 5. Checklist Yudisium (FR-YUD-01 s/d FR-YUD-05)
        const toeflScore = snapshot?.skor_toefl == null ? null : Number(snapshot.skor_toefl);
        const minimumToefl = config.get('TOEFL_MIN') ?? null;
        const toeflPass = toeflScore == null || minimumToefl == null
            ? null
            : toeflScore >= minimumToefl;
        const bebasNilaiE = snapshot?.jml_nilai_e == null ? null : Number(snapshot.jml_nilai_e) === 0;
        const checklistYudisium = {
            bebasNilaiE: {
                terpenuhi: bebasNilaiE,
                keterangan: bebasNilaiE == null
                    ? 'Data nilai belum tersedia'
                    : bebasNilaiE ? 'Tidak memiliki nilai E' : `Memiliki ${snapshot?.jml_nilai_e} matkul bernilai E`,
            },
            skorToefl: {
                terpenuhi: toeflPass,
                skor: toeflScore,
                standarMinimum: minimumToefl,
                keterangan: toeflScore == null
                    ? 'Data TOEFL belum tersedia'
                    : minimumToefl == null
                        ? 'Ambang TOEFL belum dikonfigurasi'
                        : toeflPass ? 'Memenuhi syarat TOEFL' : `Skor ${toeflScore} di bawah standar ${minimumToefl}`,
            },
            bebasPustaka: {
                terpenuhi: bebasPustaka,
                keterangan: bebasPustaka == null
                    ? 'Data tugas akhir belum tersedia'
                    : bebasPustaka ? 'Telah bebas pustaka' : 'Belum bebas pustaka',
            },
            smartLaboratory: {
                terpenuhi: allLabPassed,
                keterangan: allLabPassed == null
                    ? 'Data praktikum belum tersedia'
                    : allLabPassed ? 'Semua modul praktikum tuntas' : 'Terdapat modul praktikum yang belum tuntas',
                modul: praktikumList,
            },
            statusKelayakan: [bebasNilaiE, toeflPass, bebasPustaka, allLabPassed].some((item) => item == null)
                ? 'DATA_TIDAK_LENGKAP'
                : bebasNilaiE && toeflPass && bebasPustaka && allLabPassed
                    ? 'LENGKAP'
                    : 'BELUM_LENGKAP',
        };
        return {
            snapshot,
            presensi: {
                courses,
                totalMatkul: courses.length,
                matkulBerisiko: courses.some((course) => course.isWarning == null)
                    ? null
                    : courses.filter((course) => course.isWarning).length,
            },
            checklistYudisium,
        };
    }
}
exports.AcademicService = AcademicService;
