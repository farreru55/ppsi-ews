"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
const logger_util_1 = require("../utils/logger.util");
// ============================================================================
// KONSTANTA AKUN DOSEN (KAPRODI & SEKRETARIS PIMPINAN TETAP 1 MASING-MASING)
// ============================================================================
const DOSWAL_LIST = [
    { nidn: '0701018501', nama: 'Bagus Tilas Hidayatullah, S.Kom., M.Kom.', username: 'doswal' },
    { nidn: '0702028602', nama: 'Diana Rahmawati, S.T., M.T.', username: 'doswal.diana' },
    { nidn: '0704048404', nama: 'Arif Rahman Hakim, S.Kom., M.MT.', username: 'doswal.arif' },
    { nidn: '0706068706', nama: 'Sinta Dewi Lestari, S.SI., M.Kom.', username: 'doswal.sinta' },
    { nidn: '0707078207', nama: 'Budi Santoso, S.T., M.Kom.', username: 'doswal.budi' },
];
const DOSBING_LIST = [
    { nidn: '0705058305', nama: 'Rizky Pratama, S.Kom., M.Kom.', username: 'dosbing' },
    { nidn: '9999999999', nama: 'Nadia Kusuma Wardani, S.Kom., M.T.', username: 'dosbing2' },
    { nidn: '0708088108', nama: 'Dr. Teguh Prasetyo, S.Kom., M.Kom.', username: 'dosbing3' },
    { nidn: '0709098809', nama: 'Yulia Kartika Sari, S.SI., M.MT.', username: 'dosbing4' },
    { nidn: '0710108510', nama: 'Fajar Nugroho, S.T., M.Kom.', username: 'dosbing5' },
];
const KAPRODI_ACCOUNT = {
    nidn: '0703038003',
    nama: 'Dr. Hendra Wijaya, M.Kom.',
    username: 'kaprodi.si',
};
const STUDENTS = [
    // --- 6 MAHASISWA DEMO EXISTING (NIM & USERNAME DIPERTAHANKAN, ANGKATAN SESUAI 2 DIGIT AWAL NIM) ---
    {
        nim: '24410100007',
        username: 'mahasiswa',
        nama: 'Michael Christopher',
        angkatan: 2024,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.18,
        sksLulus: 112,
        jmlNilaiE: 1,
        ketNilaiE: 'Pemrograman Web Lanjut (E)',
        toefl: 435,
        sskm: 75,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 78,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 0,
        judulTa: 'Perancangan Early Warning System Keterlambatan Kelulusan Mahasiswa Berbasis Web',
        jmlPerpanjangan: 1,
        activeStage: 3,
        bimbinganCount: 5,
        lastBimbinganDaysAgo: 34,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '26410105001',
        username: '26410105001',
        nama: 'Bagus Tilas Mahasiswa',
        angkatan: 2026,
        semester: 2,
        sisaMasaStudi: 12,
        ipk: 3.74,
        sksLulus: 142,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 520,
        sskm: 135,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: true,
        presensi: 94,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 0,
        judulTa: 'Audit Tata Kelola Teknologi Informasi Menggunakan Framework COBIT 2019 pada Perguruan Tinggi',
        jmlPerpanjangan: 0,
        activeStage: 6,
        bimbinganCount: 9,
        lastBimbinganDaysAgo: 5,
        trendProfile: 'STABIL',
    },
    {
        nim: '24410100016',
        username: '24410100016',
        nama: 'Farrel Endra A.',
        angkatan: 2024,
        semester: 6,
        sisaMasaStudi: 2,
        ipk: 3.05,
        sksLulus: 116,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 455,
        sskm: 105,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 86,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 1,
        judulTa: 'Rancang Bangun Sistem Informasi Manajemen Inventori Gudang Berbasis QR Code',
        jmlPerpanjangan: 1,
        activeStage: 4,
        bimbinganCount: 7,
        lastBimbinganDaysAgo: 18,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '24410100013',
        username: '24410100013',
        nama: 'Novian Ardi Z.',
        angkatan: 2024,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 2.89,
        sksLulus: 108,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 460,
        sskm: 90,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 70,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 0,
        judulTa: 'Analisis User Experience Aplikasi Mobile Banking Menggunakan Metode SUS dan UEQ',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 4,
        lastBimbinganDaysAgo: 21,
        trendProfile: 'FLUKTUATIF',
    },
    {
        nim: '24410100015',
        username: '24410100015',
        nama: 'Dimitri Yusuf P.',
        angkatan: 2024,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 2.68,
        sksLulus: 106,
        jmlNilaiE: 1,
        ketNilaiE: 'Analisis Desain Sistem (E)',
        toefl: 420,
        sskm: 65,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 76,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 0,
        judulTa: 'Implementasi Business Intelligence Dashboard untuk Monitoring Penjualan Ritel',
        jmlPerpanjangan: 2,
        activeStage: 2,
        bimbinganCount: 2,
        lastBimbinganDaysAgo: 58,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '24410100017',
        username: '24410100017',
        nama: 'Rafi Firdaus F.',
        angkatan: 2024,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.12,
        sksLulus: 110,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 470,
        sskm: 100,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 84,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 1,
        judulTa: 'Pengembangan Sistem Rekomendasi Pemilihan Konsentrasi Mata Kuliah Menggunakan Content-Based Filtering',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 6,
        lastBimbinganDaysAgo: 12,
        trendProfile: 'FLUKTUATIF',
    },
    // --- ANGKATAN 2019 (SISA MASA STUDI KRITIS = 1 SEMESTER / RED ALERT) ---
    {
        nim: '19410100004',
        username: '19410100004',
        nama: 'Aditya Prakoso',
        angkatan: 2019,
        semester: 14,
        sisaMasaStudi: 1,
        ipk: 2.54,
        sksLulus: 134,
        jmlNilaiE: 2,
        ketNilaiE: 'Keamanan Informasi (E), Data Mining (E)',
        toefl: 410,
        sskm: 55,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 64,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 2,
        judulTa: 'Perancangan Sistem Informasi Pengelolaan Proyek Konstruksi Berbasis Cloud',
        jmlPerpanjangan: 2,
        activeStage: 1,
        bimbinganCount: 1,
        lastBimbinganDaysAgo: 92,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '19410100011',
        username: '19410100011',
        nama: 'Rendra Mahendra',
        angkatan: 2019,
        semester: 14,
        sisaMasaStudi: 1,
        ipk: 2.71,
        sksLulus: 138,
        jmlNilaiE: 1,
        ketNilaiE: 'Manajemen Risiko TI (E)',
        toefl: 440,
        sskm: 85,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 79,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 3,
        judulTa: 'Evaluasi Kinerja Layanan Helpdesk Menggunakan ITIL v4 pada Perusahaan Logistik',
        jmlPerpanjangan: 2,
        activeStage: 3,
        bimbinganCount: 4,
        lastBimbinganDaysAgo: 44,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '19410100023',
        username: '19410100023',
        nama: 'Dwi Cahyo Nugroho',
        angkatan: 2019,
        semester: 14,
        sisaMasaStudi: 1,
        ipk: 2.95,
        sksLulus: 140,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 455,
        sskm: 100,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 85,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 4,
        judulTa: 'Implementasi Sistem Enterprise Resource Planning Modul Purchasing Berbasis Odoo',
        jmlPerpanjangan: 2,
        activeStage: 4,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 10,
        trendProfile: 'MEMBAIK',
    },
    // --- ANGKATAN 2020 (BERAGAM: MERAH MACET, KUNING SISA 2 SEM, HIJAU SIAP SIDANG) ---
    {
        nim: '20410100008',
        username: '20410100008',
        nama: 'Nabila Putri Wulandari',
        angkatan: 2020,
        semester: 12,
        sisaMasaStudi: 2,
        ipk: 3.45,
        sksLulus: 140,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 495,
        sskm: 115,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 91,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 2,
        judulTa: 'Analisis Sentimen Ulasan Pengguna E-Commerce Menggunakan Algoritma IndoBERT',
        jmlPerpanjangan: 1,
        activeStage: 5,
        bimbinganCount: 9,
        lastBimbinganDaysAgo: 7,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '20410100019',
        username: '20410100019',
        nama: 'Galih Ramadhan',
        angkatan: 2020,
        semester: 12,
        sisaMasaStudi: 2,
        ipk: 2.38,
        sksLulus: 124,
        jmlNilaiE: 3,
        ketNilaiE: 'Basis Data Lanjut (E), Jaringan Komputer (E), Rekayasa Perangkat Lunak (E)',
        toefl: 390,
        sskm: 40,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 60,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 3,
        judulTa: 'Rancang Bangun Aplikasi Point of Sale Multi-Cabang Berbasis Web Progressive',
        jmlPerpanjangan: 2,
        activeStage: 1,
        bimbinganCount: 0,
        lastBimbinganDaysAgo: 115,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '20410100027',
        username: '20410100027',
        nama: 'Fikri Alamsyah',
        angkatan: 2020,
        semester: 12,
        sisaMasaStudi: 2,
        ipk: 2.82,
        sksLulus: 134,
        jmlNilaiE: 1,
        ketNilaiE: 'Statistika Terapan (E)',
        toefl: 430,
        sskm: 70,
        statusUkt: 'MENUNGGAK',
        memblokir: false,
        bebasPustaka: false,
        presensi: 72,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 4,
        judulTa: 'Sistem Pendukung Keputusan Pemilihan Supplier Bahan Baku Menggunakan Metode TOPSIS',
        jmlPerpanjangan: 1,
        activeStage: 2,
        bimbinganCount: 3,
        lastBimbinganDaysAgo: 52,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '20410100035',
        username: '20410100035',
        nama: 'Intan Permata Sari',
        angkatan: 2020,
        semester: 12,
        sisaMasaStudi: 2,
        ipk: 3.32,
        sksLulus: 138,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 470,
        sskm: 105,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 88,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 1,
        judulTa: 'Pengembangan Portal Layanan Alumni Terintegrasi Tracer Study Universitas',
        jmlPerpanjangan: 1,
        activeStage: 4,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 9,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '20410100041',
        username: '20410100041',
        nama: 'Kevin Wijaya Kusuma',
        angkatan: 2020,
        semester: 12,
        sisaMasaStudi: 2,
        ipk: 2.61,
        sksLulus: 130,
        jmlNilaiE: 1,
        ketNilaiE: 'Audit Sistem Informasi (E)',
        toefl: 445,
        sskm: 60,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 69,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 0,
        judulTa: 'Optimasi Rute Distribusi Logistik Menggunakan Algoritma Genetika Berbasis GIS',
        jmlPerpanjangan: 1,
        activeStage: 3,
        bimbinganCount: 3,
        lastBimbinganDaysAgo: 48,
        trendProfile: 'MEMBURUK',
    },
    // --- ANGKATAN 2021 (MAYORITAS SEDIA TA - SEMUA TAHAP & KONDISI) ---
    {
        nim: '21410100002',
        username: '21410100002',
        nama: 'Aulia Rahma Fadilah',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.88,
        sksLulus: 144,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 560,
        sskm: 155,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: true,
        presensi: 98,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 1,
        judulTa: 'Model Prediksi Churn Pelanggan SaaS B2B Menggunakan Gradient Boosting dan SHAP',
        jmlPerpanjangan: 0,
        activeStage: 6,
        bimbinganCount: 10,
        lastBimbinganDaysAgo: 4,
        trendProfile: 'STABIL',
    },
    {
        nim: '21410100009',
        username: '21410100009',
        nama: 'Bayu Setiawan Putra',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.52,
        sksLulus: 140,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 505,
        sskm: 120,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 92,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 2,
        judulTa: 'Perancangan Arsitektur Enterprise Menggunakan TOGAF ADM pada Dinas Kesehatan Kota',
        jmlPerpanjangan: 0,
        activeStage: 5,
        bimbinganCount: 9,
        lastBimbinganDaysAgo: 6,
        trendProfile: 'STABIL',
    },
    {
        nim: '21410100014',
        username: '21410100014',
        nama: 'Citra Ayu Lestari',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.66,
        sksLulus: 142,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 515,
        sskm: 128,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: true,
        presensi: 95,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 3,
        judulTa: 'Implementasi Digital Signature Berbasis QR untuk Validasi Dokumen Akademik',
        jmlPerpanjangan: 0,
        activeStage: 6,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 3,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '21410100021',
        username: '21410100021',
        nama: 'Daffa Kurniawan',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 2.91,
        sksLulus: 128,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 430,
        sskm: 80,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 83,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 4,
        judulTa: 'Sistem Monitoring Kualitas Udara Ruang Kelas Berbasis IoT dan Dashboard Realtime',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 5,
        lastBimbinganDaysAgo: 36,
        trendProfile: 'FLUKTUATIF',
    },
    {
        nim: '21410100025',
        username: '21410100025',
        nama: 'Eka Putri Ramadhani',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.41,
        sksLulus: 138,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 485,
        sskm: 112,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 89,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 2,
        judulTa: 'Analisis Tingkat Kematangan Keamanan Informasi Berdasarkan Indeks KAMI',
        jmlPerpanjangan: 0,
        activeStage: 4,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 8,
        trendProfile: 'STABIL',
    },
    {
        nim: '21410100030',
        username: '21410100030',
        nama: 'Fauzan Hakim',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 2.49,
        sksLulus: 122,
        jmlNilaiE: 2,
        ketNilaiE: 'Pemrograman Mobile (E), Manajemen Proyek TI (E)',
        toefl: 405,
        sskm: 48,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 66,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 3,
        judulTa: 'Pengembangan Aplikasi Crowdfunding Sosial Berbasis Microservices',
        jmlPerpanjangan: 1,
        activeStage: 2,
        bimbinganCount: 2,
        lastBimbinganDaysAgo: 64,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '21410100036',
        username: '21410100036',
        nama: 'Gita Savitri Maharani',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.79,
        sksLulus: 142,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 540,
        sskm: 140,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: true,
        presensi: 96,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 4,
        judulTa: 'Penerapan Process Mining untuk Evaluasi Alur Pelayanan Rawat Jalan Rumah Sakit',
        jmlPerpanjangan: 0,
        activeStage: 6,
        bimbinganCount: 10,
        lastBimbinganDaysAgo: 6,
        trendProfile: 'STABIL',
    },
    {
        nim: '21410100042',
        username: '21410100042',
        nama: 'Hendra Gunawan',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 2.74,
        sksLulus: 126,
        jmlNilaiE: 1,
        ketNilaiE: 'Interaksi Manusia Komputer (E)',
        toefl: 438,
        sskm: 82,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 73,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 0,
        judulTa: 'Rancang Bangun Sistem Informasi Manajemen Event Kampus Terintegrasi E-Ticket',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 4,
        lastBimbinganDaysAgo: 32,
        trendProfile: 'FLUKTUATIF',
    },
    {
        nim: '21410100047',
        username: '21410100047',
        nama: 'Indra Kusuma Jaya',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 2.63,
        sksLulus: 124,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 415,
        sskm: 50,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 77,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 1,
        judulTa: 'Sistem Pelaporan Kerusakan Fasilitas Kampus Menggunakan Geofencing Berbasis Android',
        jmlPerpanjangan: 1,
        activeStage: 1,
        bimbinganCount: 0,
        lastBimbinganDaysAgo: 88,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '21410100053',
        username: '21410100053',
        nama: 'Jasmine Azzahra',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.58,
        sksLulus: 140,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 510,
        sskm: 125,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 93,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 2,
        judulTa: 'Pengembangan Chatbot Layanan Akademik Berbasis Retrieval-Augmented Generation',
        jmlPerpanjangan: 0,
        activeStage: 5,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 4,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '21410100059',
        username: '21410100059',
        nama: 'Lukman Hakim',
        angkatan: 2021,
        semester: 8,
        sisaMasaStudi: 6,
        ipk: 3.02,
        sksLulus: 132,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 452,
        sskm: 95,
        statusUkt: 'MENUNGGAK',
        memblokir: false,
        bebasPustaka: false,
        presensi: 81,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 3,
        judulTa: 'Perancangan Sistem Informasi Manajemen Bengkel Otomotif dengan Reminder Servis WhatsApp',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 6,
        lastBimbinganDaysAgo: 16,
        trendProfile: 'STABIL',
    },
    // --- ANGKATAN 2022 (SEMESTER 7-8, AWAL/PERTENGAHAN TA) ---
    {
        nim: '22410100003',
        username: '22410100003',
        nama: 'Maya Anggraini',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 3.81,
        sksLulus: 134,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 530,
        sskm: 130,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 96,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 4,
        judulTa: 'Analisis Faktor Adopsi Pembayaran QRIS pada UMKM Kuliner Menggunakan Model UTAUT2',
        jmlPerpanjangan: 0,
        activeStage: 4,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 7,
        trendProfile: 'STABIL',
    },
    {
        nim: '22410100010',
        username: '22410100010',
        nama: 'Naufal Rizky Pratama',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 3.24,
        sksLulus: 128,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 465,
        sskm: 108,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 87,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 0,
        judulTa: 'Pengembangan Sistem Penjadwalan Ruang Laboratorium Otomatis Berbasis Constraint Programming',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 6,
        lastBimbinganDaysAgo: 9,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '22410100018',
        username: '22410100018',
        nama: 'Olivia Tanuwijaya',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 3.91,
        sksLulus: 138,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 585,
        sskm: 160,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 97,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 1,
        judulTa: 'Sistem Deteksi Penipuan Transaksi Pembayaran Digital Menggunakan Graph Neural Network',
        jmlPerpanjangan: 0,
        activeStage: 5,
        bimbinganCount: 9,
        lastBimbinganDaysAgo: 3,
        trendProfile: 'STABIL',
    },
    {
        nim: '22410100024',
        username: '22410100024',
        nama: 'Pandu Wicaksono',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 2.86,
        sksLulus: 120,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 440,
        sskm: 72,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 71,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 2,
        judulTa: 'Rancang Bangun Sistem Informasi Manajemen Koperasi Simpan Pinjam Berbasis Web',
        jmlPerpanjangan: 0,
        activeStage: 2,
        bimbinganCount: 3,
        lastBimbinganDaysAgo: 26,
        trendProfile: 'FLUKTUATIF',
    },
    {
        nim: '22410100029',
        username: '22410100029',
        nama: 'Qoriatul Hasanah',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 3.37,
        sksLulus: 132,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 478,
        sskm: 110,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 90,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 3,
        judulTa: 'Integrasi Sistem Informasi Pengadaan Barang dengan E-Catalog Menggunakan REST API',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 7,
        lastBimbinganDaysAgo: 11,
        trendProfile: 'STABIL',
    },
    {
        nim: '22410100034',
        username: '22410100034',
        nama: 'Reza Pahlevi',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 2.42,
        sksLulus: 114,
        jmlNilaiE: 2,
        ketNilaiE: 'Algoritma Pemrograman (E), Sistem Operasi (E)',
        toefl: 395,
        sskm: 35,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 62,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 4,
        judulTa: 'Pengembangan Aplikasi Pemesanan Lapangan Olahraga Terpadu Berbasis Flutter',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 1,
        lastBimbinganDaysAgo: 55,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '22410100040',
        username: '22410100040',
        nama: 'Salsa Bila Khairunnisa',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 3.62,
        sksLulus: 136,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 498,
        sskm: 122,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 94,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 0,
        judulTa: 'Perancangan Dashboard Analitik Kinerja Karyawan Berbasis Balanced Scorecard',
        jmlPerpanjangan: 0,
        activeStage: 4,
        bimbinganCount: 7,
        lastBimbinganDaysAgo: 6,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '22410100046',
        username: '22410100046',
        nama: 'Taufik Hidayat',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 2.98,
        sksLulus: 124,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 448,
        sskm: 88,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 82,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 1,
        judulTa: 'Sistem Informasi Manajemen Aset TI dengan Pelacakan Pemeliharaan Preventif',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 5,
        lastBimbinganDaysAgo: 35,
        trendProfile: 'FLUKTUATIF',
    },
    {
        nim: '22410100052',
        username: '22410100052',
        nama: 'Vina Oktaviani',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 3.49,
        sksLulus: 134,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 490,
        sskm: 118,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 91,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 2,
        judulTa: 'Implementasi Sistem Manajemen Dokumen ISO 9001:2015 Berbasis Web',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 6,
        lastBimbinganDaysAgo: 8,
        trendProfile: 'STABIL',
    },
    {
        nim: '22410100058',
        username: '22410100058',
        nama: 'Wahyu Adi Saputra',
        angkatan: 2022,
        semester: 7,
        sisaMasaStudi: 7,
        ipk: 2.58,
        sksLulus: 118,
        jmlNilaiE: 1,
        ketNilaiE: 'Sistem Enterprise (E)',
        toefl: 422,
        sskm: 58,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 68,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 3,
        judulTa: 'Pengembangan Sistem Monitoring Distribusi Bantuan Sosial Daerah Berbasis WebGIS',
        jmlPerpanjangan: 0,
        activeStage: 2,
        bimbinganCount: 2,
        lastBimbinganDaysAgo: 49,
        trendProfile: 'MEMBURUK',
    },
    // --- ANGKATAN 2023 (SEMESTER 6, AWAL PROPOSAL & PEMANTAUAN DINI) ---
    {
        nim: '23410100005',
        username: '23410100005',
        nama: 'Yosef Christian Santoso',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.72,
        sksLulus: 118,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 525,
        sskm: 115,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 95,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 4,
        judulTa: 'Perancangan Sistem Informasi Pengelolaan Magang dan Kerja Praktik Terpadu',
        jmlPerpanjangan: 0,
        activeStage: 2,
        bimbinganCount: 5,
        lastBimbinganDaysAgo: 6,
        trendProfile: 'STABIL',
    },
    {
        nim: '23410100012',
        username: '23410100012',
        nama: 'Zahra Nabila Putri',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.55,
        sksLulus: 116,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 480,
        sskm: 102,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 90,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 0,
        judulTa: 'Analisis Kepuasan Pengguna Portal Pembelajaran Daring Menggunakan WebQual 4.0',
        jmlPerpanjangan: 0,
        activeStage: 2,
        bimbinganCount: 4,
        lastBimbinganDaysAgo: 10,
        trendProfile: 'STABIL',
    },
    {
        nim: '23410100020',
        username: '23410100020',
        nama: 'Bima Sakti Pradana',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 2.81,
        sksLulus: 106,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 435,
        sskm: 68,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 67,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 1,
        judulTa: 'Rancang Bangun Aplikasi Manajemen Antrean Klinik Pratama Berbasis Mobile',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 2,
        lastBimbinganDaysAgo: 28,
        trendProfile: 'FLUKTUATIF',
    },
    {
        nim: '23410100028',
        username: '23410100028',
        nama: 'Clara Stefani',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.68,
        sksLulus: 120,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 512,
        sskm: 124,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 93,
        statusAktif: true,
        doswalIdx: 0,
        dosbingIdx: 2,
        judulTa: 'Pengembangan Sistem Rekomendasi Buku Perpustakaan Menggunakan Collaborative Filtering',
        jmlPerpanjangan: 0,
        activeStage: 3,
        bimbinganCount: 6,
        lastBimbinganDaysAgo: 5,
        trendProfile: 'STABIL',
    },
    {
        nim: '23410100033',
        username: '23410100033',
        nama: 'Danang Tri Atmaja',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 2.69,
        sksLulus: 102,
        jmlNilaiE: 1,
        ketNilaiE: 'Pemrograman Berorientasi Objek (E)',
        toefl: 428,
        sskm: 62,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        bebasPustaka: false,
        presensi: 74,
        statusAktif: true,
        doswalIdx: 1,
        dosbingIdx: 3,
        judulTa: 'Sistem Informasi Manajemen Penyewaan Alat Fotografi Berbasis Web',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 2,
        lastBimbinganDaysAgo: 39,
        trendProfile: 'MEMBURUK',
    },
    {
        nim: '23410100044',
        username: '23410100044',
        nama: 'Elisa Mariana',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.44,
        sksLulus: 114,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 472,
        sskm: 106,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 89,
        statusAktif: true,
        doswalIdx: 2,
        dosbingIdx: 4,
        judulTa: 'Perancangan Sistem Informasi Reservasi dan Manajemen Meja Restoran Berbasis QR',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 4,
        lastBimbinganDaysAgo: 11,
        trendProfile: 'STABIL',
    },
    {
        nim: '23410100051',
        username: '23410100051',
        nama: 'Farhan Maulana',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.15,
        sksLulus: 112,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 458,
        sskm: 104,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 86,
        statusAktif: true,
        doswalIdx: 3,
        dosbingIdx: 0,
        judulTa: 'Implementasi Progressive Web App untuk Monitoring Progres Pekerjaan Lapangan',
        jmlPerpanjangan: 0,
        activeStage: 2,
        bimbinganCount: 5,
        lastBimbinganDaysAgo: 13,
        trendProfile: 'MEMBAIK',
    },
    {
        nim: '23410100060',
        username: '23410100060',
        nama: 'Hana Kartika Putri',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.29,
        sksLulus: 116,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 468,
        sskm: 84,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 88,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 2,
        judulTa: 'Pengembangan Sistem Pelacakan Pengiriman Paket Berbasis Webhook dan Peta Interaktif',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 3,
        lastBimbinganDaysAgo: 15,
        trendProfile: 'STABIL',
    },
    // --- 1 MAHASISWA KONDISI KHUSUS: BELUM_DIPINDAI (TANPA BARIS DI risk_score) ---
    {
        nim: '23410100099',
        username: 'mhs.baru',
        nama: 'Raka Pratama Wijaya',
        angkatan: 2023,
        semester: 6,
        sisaMasaStudi: 8,
        ipk: 3.40,
        sksLulus: 110,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 465,
        sskm: 100,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 90,
        statusAktif: true,
        doswalIdx: 4,
        dosbingIdx: 4,
        judulTa: 'Perancangan Sistem Informasi Pengelolaan Prestasi Kemahasiswaan Berbasis Web',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 1,
        lastBimbinganDaysAgo: 4,
        trendProfile: 'STABIL',
        skipRiskScan: true,
    },
    // --- 2 MAHASISWA NONAKTIF (LULUS / CUTI - MENGUJI FILTER status_aktif = TRUE) ---
    {
        nim: '20410100091',
        username: '20410100091',
        nama: 'Andi Kurnia (Alumni)',
        angkatan: 2020,
        semester: 8,
        sisaMasaStudi: 0,
        ipk: 3.85,
        sksLulus: 144,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 545,
        sskm: 145,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: true,
        presensi: 96,
        statusAktif: false,
        doswalIdx: 0,
        dosbingIdx: 0,
        judulTa: 'Implementasi Data Warehouse Akademik untuk Pelaporan PDDikti',
        jmlPerpanjangan: 0,
        activeStage: 6,
        bimbinganCount: 8,
        lastBimbinganDaysAgo: 180,
        trendProfile: 'STABIL',
        skipRiskScan: true,
    },
    {
        nim: '21410100092',
        username: '21410100092',
        nama: 'Putra Mahesa (Cuti)',
        angkatan: 2021,
        semester: 7,
        sisaMasaStudi: 5,
        ipk: 3.01,
        sksLulus: 108,
        jmlNilaiE: 0,
        ketNilaiE: 'Tidak ada nilai E',
        toefl: 450,
        sskm: 90,
        statusUkt: 'LUNAS',
        memblokir: false,
        bebasPustaka: false,
        presensi: 80,
        statusAktif: false,
        doswalIdx: 1,
        dosbingIdx: 1,
        judulTa: 'Perancangan Aplikasi Manajemen Proyek Freelance Berbasis Web',
        jmlPerpanjangan: 0,
        activeStage: 1,
        bimbinganCount: 0,
        lastBimbinganDaysAgo: 200,
        trendProfile: 'STABIL',
        skipRiskScan: true,
    },
];
// ============================================================================
// TEMPLATE TOPIK BIMBINGAN, JAM, DAN KONSELING
// ============================================================================
const TAHAP_LIST = [
    { urutan: 1, tahap: 'Proposal', ket: 'Judul & pembimbing disetujui' },
    { urutan: 2, tahap: 'Sempro', ket: 'Lulus seminar proposal' },
    { urutan: 3, tahap: 'Bimbingan', ket: 'Proses bimbingan rutin' },
    { urutan: 4, tahap: 'Semhas', ket: 'Syarat: min. 8 bimbingan' },
    { urutan: 5, tahap: 'Sidang', ket: 'Syarat: lulus Semhas & bebas E' },
    { urutan: 6, tahap: 'Yudisium', ket: 'Syarat: Bebas Pustaka, TOEFL, SSKM' },
];
const BIMBINGAN_TEMPLATES = [
    {
        topik: 'Diskusi topik, latar belakang, dan rumusan masalah',
        catatan: 'Pertajam urgensi penelitian dan sertakan data pendukung dari objek studi.',
        jamMulai: '08:30',
        jamSelesai: '09:30',
    },
    {
        topik: 'Review Bab I & Bab II tinjauan pustaka',
        catatan: 'Tambahkan minimal 5 referensi jurnal terindeks 5 tahun terakhir dan rapikan sitasi.',
        jamMulai: '10:00',
        jamSelesai: '11:00',
    },
    {
        topik: 'Finalisasi proposal dan persiapan Seminar Proposal',
        catatan: 'Perjelas ruang lingkup, metodologi penelitian, serta jadwal pengerjaan.',
        jamMulai: '13:00',
        jamSelesai: '14:00',
    },
    {
        topik: 'Evaluasi revisi pasca Seminar Proposal & desain sistem',
        catatan: 'Lengkapi diagram BPMN/UML, ERD, dan validasi kebutuhan fungsional dengan stakeholder.',
        jamMulai: '09:00',
        jamSelesai: '10:15',
    },
    {
        topik: 'Review implementasi modul inti dan integrasi basis data',
        catatan: 'Perbaiki validasi input, penanganan error API, dan normalisasi relasi tabel.',
        jamMulai: '14:00',
        jamSelesai: '15:15',
    },
    {
        topik: 'Pengujian fungsional sistem & evaluasi hasil eksperimen',
        catatan: 'Susun skenario black-box testing lengkap beserta bukti tangkapan layar hasil uji.',
        jamMulai: '10:30',
        jamSelesai: '11:30',
    },
    {
        topik: 'Review Bab IV analisis hasil & pembahasan',
        catatan: 'Bandingkan hasil implementasi dengan rumusan masalah dan tambahkan interpretasi metrik.',
        jamMulai: '13:30',
        jamSelesai: '14:45',
    },
    {
        topik: 'Finalisasi draft laporan lengkap untuk Seminar Hasil',
        catatan: 'Periksa format penulisan, abstrak bahasa Inggris, daftar pustaka, dan lampiran.',
        jamMulai: '09:30',
        jamSelesai: '10:30',
    },
    {
        topik: 'Revisi pasca Seminar Hasil & persiapan Sidang Tugas Akhir',
        catatan: 'Tuntaskan seluruh catatan penguji dan siapkan slide presentasi beserta demo aplikasi.',
        jamMulai: '15:00',
        jamSelesai: '16:00',
    },
    {
        topik: 'Verifikasi final naskah TA & kelengkapan yudisium',
        catatan: 'Naskah disetujui untuk penjilidan, unggah repositori, dan pengurusan bebas pustaka.',
        jamMulai: '11:00',
        jamSelesai: '12:00',
    },
];
const COUNSELING_AKADEMIK_CASES = [
    {
        kendala: 'Kehadiran kuliah di beberapa mata kuliah inti turun di bawah 75% akibat bentrok kerja paruh waktu.',
        rekomendasi: 'Susun ulang jadwal kerja dan wajib hadir penuh pada sisa pertemuan semester ini.',
    },
    {
        kendala: 'Masih terdapat mata kuliah bernilai E yang menghambat pendaftaran sidang dan kelulusan.',
        rekomendasi: 'Programkan ulang mata kuliah prasyarat pada KRS berjalan dan ikuti asistensi mingguan.',
    },
    {
        kendala: 'Poin SSKM masih di bawah batas minimal 100 poin prodi menjelang akhir masa studi.',
        rekomendasi: 'Ikuti minimal 3 seminar nasional/lokakarya terverifikasi kemahasiswaan dalam 2 bulan.',
    },
    {
        kendala: 'Terdapat kendala administrasi pembayaran UKT yang berpotensi memblokir pendaftaran ujian.',
        rekomendasi: 'Ajukan konsultasi skema keringanan/cicilan resmi ke bagian keuangan (BAUK) segera.',
    },
    {
        kendala: 'Skor TOEFL belum mencapai ambang minimal 450 sebagai syarat wajib yudisium.',
        rekomendasi: 'Daftar program pelatihan dan tes ulang TOEFL di Pusat Bahasa Universitas Dinamika.',
    },
    {
        kendala: 'Sisa masa studi semakin sempit sementara penyelesaian laporan Tugas Akhir masih tertunda.',
        rekomendasi: 'Buat target milestone per dua minggu dan laporkan progres rutin ke dosen wali & dosbing.',
    },
    {
        kendala: 'Kesulitan manajemen waktu antara penyelesaian revisi TA dan pengambilan data lapangan.',
        rekomendasi: 'Tetapkan jadwal konsultasi tetap mingguan serta pecah target pengerjaan per bab.',
    },
    {
        kendala: 'Penurunan IPK sementara di bawah 2.75 karena beban SKS terlalu padat di semester lalu.',
        rekomendasi: 'Fokus perbaikan nilai inti dan pantau capaian UTS/UAS bersama dosen wali.',
    },
];
const COUNSELING_TA_CASES = [
    {
        kendala: 'Tidak melakukan bimbingan lebih dari 30 hari karena kendala pengambilan data pada instansi mitra.',
        rekomendasi: 'Gunakan data sekunder tervalidasi atau ajukan surat pengantar resmi prodi dalam 7 hari.',
    },
    {
        kendala: 'Implementasi modul utama aplikasi terhambat bug integrasi API dan desain basis data.',
        rekomendasi: 'Sederhanakan cakupan fitur prioritas dan jadwalkan sesi review kode minggu depan.',
    },
    {
        kendala: 'Revisi pasca Seminar Proposal belum diselesaikan sehingga progres tertahan di tahap awal.',
        rekomendasi: 'Kirim dokumen perbaikan Bab I-III bertahap setiap hari Jumat selama 3 minggu ke depan.',
    },
    {
        kendala: 'Belum memenuhi minimal 8 sesi bimbingan terverifikasi mendekati batas pendaftaran Semhas.',
        rekomendasi: 'Jadwalkan bimbingan intensif dua kali per minggu dengan target output terukur tiap sesi.',
    },
    {
        kendala: 'Metodologi pengujian dan analisis evaluasi hasil di Bab IV belum sesuai masukan penguji.',
        rekomendasi: 'Lakukan uji ulang skenario fungsional dan lengkapi tabel analisis perbandingan hasil.',
    },
];
// ============================================================================
// HELPER TANGGAL & PERHITUNGAN SKOR RISIKO (IDENTIK DENGAN RiskService)
// ============================================================================
function dateOffset(daysAgo) {
    const now = new Date();
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    wib.setUTCDate(wib.getUTCDate() - daysAgo);
    return wib.toISOString().slice(0, 10);
}
function timestampOffset(daysAgo, hour = 9, minute = 0) {
    const now = new Date();
    const dt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    dt.setHours(hour, minute, 0, 0);
    return dt;
}
function computeRiskScore(params) {
    let skorTa = 0;
    if (params.hariMacet > 40)
        skorTa += 60;
    else if (params.hariMacet > 30)
        skorTa += 45;
    else if (params.hariMacet > 14)
        skorTa += 20;
    if (params.jmlPerpanjangan >= 2)
        skorTa += 30;
    else if (params.jmlPerpanjangan === 1)
        skorTa += 15;
    if (params.bimbinganTerverifikasi < 4)
        skorTa += 15;
    skorTa = Math.min(100, skorTa);
    let skorAkad = 0;
    if (params.presensi < 75)
        skorAkad += 45;
    if (params.jmlNilaiE > 0)
        skorAkad += 35;
    if (params.ipk < 2.75)
        skorAkad += 25;
    if (params.toefl < 450)
        skorAkad += 15;
    skorAkad = Math.min(100, skorAkad);
    let skorSskm = 0;
    if (params.sskm < 100) {
        skorSskm = Math.min(100, Math.round(((100 - params.sskm) / 100) * 100 * 1.5));
    }
    const skorKeu = params.statusUkt === 'MENUNGGAK' ? (params.memblokir ? 100 : 75) : 0;
    const skorTotal = Math.min(100, Math.round((skorTa * 40 + skorAkad * 30 + skorSskm * 15 + skorKeu * 15) / 100));
    let status = 'HIJAU';
    if (skorTotal >= 70 || params.sisaMasaStudi <= 1) {
        status = 'MERAH';
    }
    else if (skorTotal >= 40 ||
        params.sisaMasaStudi <= 2 ||
        params.presensi < 75 ||
        params.hariMacet > 30 ||
        (params.statusUkt === 'MENUNGGAK' && params.memblokir)) {
        status = 'KUNING';
    }
    const pemicuList = [];
    if (params.presensi < 75)
        pemicuList.push(`Presensi ${params.presensi}%`);
    if (params.hariMacet > 30)
        pemicuList.push(`Bimbingan macet ${params.hariMacet} hari`);
    if (params.jmlNilaiE > 0)
        pemicuList.push(`${params.jmlNilaiE} Nilai E`);
    if (params.statusUkt === 'MENUNGGAK')
        pemicuList.push('Tunggakan UKT');
    if (params.sskm < 100)
        pemicuList.push(`SSKM ${params.sskm}/100`);
    if (params.sisaMasaStudi <= 2)
        pemicuList.push(`Sisa masa studi ${params.sisaMasaStudi} sem`);
    const pemicuUtama = pemicuList.length > 0 ? pemicuList.join(' & ') : 'Terpantau aman';
    return { skorTa, skorAkad, skorSskm, skorKeu, skorTotal, status, pemicuUtama };
}
// ============================================================================
// MAIN SEEDER
// ============================================================================
async function seedData() {
    logger_util_1.logger.info('Memulai seeding komprehensif 1 tahun database EWS...');
    // 1. Program Studi
    await (0, database_1.query)(`
    INSERT INTO program_studi (kode_prodi, nama_prodi, fakultas)
    VALUES ('SI', 'S1 Sistem Informasi', 'Fakultas Teknologi dan Informatika')
    ON CONFLICT (kode_prodi) DO NOTHING
  `);
    const prodiRes = await (0, database_1.query)(`SELECT prodi_id FROM program_studi WHERE kode_prodi = 'SI'`);
    const prodiId = Number(prodiRes.rows[0].prodi_id);
    // 2. Roles
    const roleNames = ['MAHASISWA', 'DOSEN_WALI', 'DOSBING_TA', 'KAPRODI', 'SEKRETARIS_PIMPINAN'];
    for (const r of roleNames) {
        await (0, database_1.query)(`INSERT INTO roles (nama_role) VALUES ($1) ON CONFLICT (nama_role) DO NOTHING`, [r]);
    }
    const rolesRes = await (0, database_1.query)(`SELECT role_id, nama_role FROM roles`);
    const roleMap = {};
    for (const r of rolesRes.rows)
        roleMap[r.nama_role] = Number(r.role_id);
    const passwordHash = await bcryptjs_1.default.hash('password123', 10);
    // 3. Dosen & Akun (5 DOSEN_WALI, 5 DOSBING_TA, 1 KAPRODI)
    const allDosenAccounts = [
        ...DOSWAL_LIST.map((d) => ({ ...d, roles: ['DOSEN_WALI'] })),
        ...DOSBING_LIST.map((d) => ({ ...d, roles: ['DOSBING_TA'] })),
        { ...KAPRODI_ACCOUNT, roles: ['KAPRODI'] },
    ];
    const userIdByUsername = {};
    for (let i = 0; i < allDosenAccounts.length; i++) {
        const d = allDosenAccounts[i];
        await (0, database_1.query)(`INSERT INTO dosen (nidn, nama, prodi_id, email, no_wa)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (nidn) DO UPDATE SET nama = EXCLUDED.nama, email = EXCLUDED.email`, [d.nidn, d.nama, prodiId, `${d.username}@dinamika.ac.id`, `081234560${String(10 + i).padStart(2, '0')}`]);
        const uRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, nidn, prodi_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (nidn) DO UPDATE
         SET username = EXCLUDED.username, password_hash = EXCLUDED.password_hash,
             nama = EXCLUDED.nama, prodi_id = EXCLUDED.prodi_id
       RETURNING user_id`, [d.username, passwordHash, d.nama, d.nidn, prodiId]);
        const uid = Number(uRes.rows[0].user_id);
        userIdByUsername[d.username] = uid;
        await (0, database_1.query)(`DELETE FROM user_roles WHERE user_id = $1`, [uid]);
        for (const rName of d.roles) {
            await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [uid, roleMap[rName]]);
        }
    }
    // 4. Sekretaris Pimpinan (TETAP 1)
    const sekpimRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, prodi_id)
     VALUES ('sekpim', $1, 'Sekretaris Pimpinan', $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, nama = EXCLUDED.nama
     RETURNING user_id`, [passwordHash, prodiId]);
    const sekpimUserId = Number(sekpimRes.rows[0].user_id);
    userIdByUsername['sekpim'] = sekpimUserId;
    await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [sekpimUserId, roleMap['SEKRETARIS_PIMPINAN']]);
    // 5. Mahasiswa (45 mahasiswa lintas angkatan & skenario)
    const studentUserIdByNim = {};
    const taIdByNim = {};
    for (let idx = 0; idx < STUDENTS.length; idx++) {
        const s = STUDENTS[idx];
        const derivedAngkatan = 2000 + parseInt(s.nim.slice(0, 2), 10);
        const angkatan = Number.isInteger(derivedAngkatan) ? derivedAngkatan : s.angkatan;
        const phone = `0813${String(50000000 + idx * 137).slice(0, 8)}`;
        const email = `${s.nim}@dinamika.ac.id`;
        await (0, database_1.query)(`INSERT INTO mahasiswa (
         nim, nama, prodi_id, angkatan, semester, sisa_masa_studi, ipk,
         sks_lulus, jml_nilai_e, ket_nilai_e, skor_toefl, poin_sskm,
         status_ukt, memblokir_pendaftaran, bebas_pustaka, presensi_terendah,
         status_aktif, no_wa, email
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
       ON CONFLICT (nim) DO UPDATE SET
         angkatan = EXCLUDED.angkatan,
         semester = EXCLUDED.semester,
         sisa_masa_studi = EXCLUDED.sisa_masa_studi,
         ipk = EXCLUDED.ipk,
         sks_lulus = EXCLUDED.sks_lulus,
         jml_nilai_e = EXCLUDED.jml_nilai_e,
         ket_nilai_e = EXCLUDED.ket_nilai_e,
         skor_toefl = EXCLUDED.skor_toefl,
         poin_sskm = EXCLUDED.poin_sskm,
         status_ukt = EXCLUDED.status_ukt,
         memblokir_pendaftaran = EXCLUDED.memblokir_pendaftaran,
         bebas_pustaka = EXCLUDED.bebas_pustaka,
         presensi_terendah = EXCLUDED.presensi_terendah,
         status_aktif = EXCLUDED.status_aktif,
         no_wa = COALESCE(mahasiswa.no_wa, EXCLUDED.no_wa),
         email = COALESCE(mahasiswa.email, EXCLUDED.email)`, [
            s.nim,
            s.nama,
            prodiId,
            angkatan,
            s.semester,
            s.sisaMasaStudi,
            s.ipk,
            s.sksLulus,
            s.jmlNilaiE,
            s.ketNilaiE,
            s.toefl,
            s.sskm,
            s.statusUkt,
            s.memblokir,
            s.bebasPustaka,
            s.presensi,
            s.statusAktif,
            phone,
            email,
        ]);
        const existingUserRes = await (0, database_1.query)(`SELECT user_id, username, nim FROM users WHERE nim = $1 OR username = $2`, [s.nim, s.username]);
        const conflictUser = existingUserRes.rows.find((u) => u.username === s.username && u.nim !== s.nim);
        if (conflictUser) {
            throw new Error(`Username demo ${s.username} sudah dipakai akun lain.`);
        }
        const existingStudentUser = existingUserRes.rows.find((u) => u.nim === s.nim);
        const studentUserId = existingStudentUser
            ? Number(existingStudentUser.user_id)
            : Number((await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, nim, prodi_id, is_aktif)
               VALUES ($1, $2, $3, $4, $5, $6)
               RETURNING user_id`, [s.username, passwordHash, s.nama, s.nim, prodiId, s.statusAktif])).rows[0].user_id);
        studentUserIdByNim[s.nim] = studentUserId;
        userIdByUsername[s.username] = studentUserId;
        await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [studentUserId, roleMap['MAHASISWA']]);
    }
    // 6. Relasi Bimbingan (DOSEN_WALI & DOSBING_TA terdistribusi merata ke 5 dosen masing-masing)
    await (0, database_1.withTransaction)(async (client) => {
        const allSeededNims = STUDENTS.map((s) => s.nim);
        await client.query(`UPDATE relasi_bimbingan
       SET is_aktif = FALSE
       WHERE is_aktif = TRUE AND nim = ANY($1::varchar[])`, [allSeededNims]);
        for (const s of STUDENTS) {
            const doswalNidn = DOSWAL_LIST[s.doswalIdx].nidn;
            const dosbingNidn = DOSBING_LIST[s.dosbingIdx].nidn;
            await client.query(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, is_aktif)
         VALUES ($1, $2, 'DOSEN_WALI', $3)`, [s.nim, doswalNidn, s.statusAktif]);
            await client.query(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, is_aktif)
         VALUES ($1, $2, 'DOSBING_TA', $3)`, [s.nim, dosbingNidn, s.statusAktif]);
        }
        // Tambahkan beberapa relasi historis (is_aktif = FALSE) untuk simulasi perpindahan pembimbing
        await client.query(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, is_aktif)
       SELECT '24410100007'::varchar, $1::varchar, 'DOSBING_TA'::varchar, FALSE
       WHERE NOT EXISTS (
         SELECT 1 FROM relasi_bimbingan
         WHERE nim = '24410100007' AND nidn = $1::varchar AND jenis = 'DOSBING_TA' AND is_aktif = FALSE
       )`, [DOSBING_LIST[1].nidn]);
    });
    // 7. Tugas Akhir & Milestone (6 tahap sesuai progres masing-masing mahasiswa)
    for (const s of STUDENTS) {
        const taRes = await (0, database_1.query)(`INSERT INTO tugas_akhir (
         nim, judul, jml_perpanjangan, bimbingan_terverifikasi, bimbingan_minimal, hari_tanpa_bimbingan
       )
       VALUES ($1, $2, $3, $4, 8, $5)
       ON CONFLICT (nim) DO UPDATE SET
         judul = EXCLUDED.judul,
         jml_perpanjangan = EXCLUDED.jml_perpanjangan,
         bimbingan_terverifikasi = GREATEST(tugas_akhir.bimbingan_terverifikasi, EXCLUDED.bimbingan_terverifikasi),
         hari_tanpa_bimbingan = EXCLUDED.hari_tanpa_bimbingan
       RETURNING ta_id`, [s.nim, s.judulTa, s.jmlPerpanjangan, s.bimbinganCount, s.lastBimbinganDaysAgo]);
        const taId = Number(taRes.rows[0].ta_id);
        taIdByNim[s.nim] = taId;
        for (const t of TAHAP_LIST) {
            const msStatus = t.urutan < s.activeStage
                ? 'SELESAI'
                : t.urutan === s.activeStage
                    ? 'AKTIF'
                    : 'MENUNGGU';
            const durasi = msStatus === 'SELESAI'
                ? `${14 + t.urutan * 7} hari`
                : msStatus === 'AKTIF'
                    ? `${Math.max(7, s.lastBimbinganDaysAgo + 12)} hari`
                    : '-';
            await (0, database_1.query)(`INSERT INTO ta_milestone (ta_id, urutan, tahap, status, durasi, keterangan)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (ta_id, urutan) DO UPDATE SET
           status = EXCLUDED.status,
           durasi = EXCLUDED.durasi`, [taId, t.urutan, t.tahap, msStatus, durasi, t.ket]);
        }
    }
    // 8. Bimbingan Log (Rentang 1 Tahun Penuh dengan jam_mulai & jam_selesai, append-only safe)
    let seededBimbinganCount = 0;
    for (let sIdx = 0; sIdx < STUDENTS.length; sIdx++) {
        const s = STUDENTS[sIdx];
        const taId = taIdByNim[s.nim];
        const dosbingNidn = DOSBING_LIST[s.dosbingIdx].nidn;
        const existingCountRes = await (0, database_1.query)(`SELECT COUNT(*)::int AS cnt FROM bimbingan_log WHERE ta_id = $1`, [taId]);
        const existingCount = Number(existingCountRes.rows[0]?.cnt || 0);
        if (existingCount === 0 && s.bimbinganCount > 0) {
            // Sebar sesi bimbingan secara kronologis sepanjang 1 tahun terakhir sampai lastBimbinganDaysAgo
            const spanDays = Math.min(340, Math.max(s.bimbinganCount * 24, 90));
            const oldestDaysAgo = Math.min(355, s.lastBimbinganDaysAgo + spanDays);
            const step = s.bimbinganCount > 1
                ? (oldestDaysAgo - s.lastBimbinganDaysAgo) / (s.bimbinganCount - 1)
                : 0;
            // Tentukan indeks sesi yang memperbarui milestone secara kronologis dan unik
            const milestoneIdxMap = new Map();
            const stagesToMark = TAHAP_LIST.slice(0, s.activeStage).map((t) => t.tahap);
            if (s.bimbinganCount >= stagesToMark.length) {
                stagesToMark.forEach((stageName, stageIdx) => {
                    const targetSessionIdx = stageIdx === 0
                        ? 0
                        : Math.min(s.bimbinganCount - (stagesToMark.length - stageIdx), Math.max(stageIdx, Math.round((stageIdx / stagesToMark.length) * s.bimbinganCount)));
                    milestoneIdxMap.set(targetSessionIdx, stageName);
                });
            }
            else {
                for (let idxMark = 0; idxMark < s.bimbinganCount; idxMark++) {
                    milestoneIdxMap.set(idxMark, stagesToMark[idxMark]);
                }
            }
            for (let i = 0; i < s.bimbinganCount; i++) {
                const daysAgo = Math.max(s.lastBimbinganDaysAgo, Math.round(oldestDaysAgo - i * step));
                const tgl = dateOffset(daysAgo);
                const tpl = BIMBINGAN_TEMPLATES[i % BIMBINGAN_TEMPLATES.length];
                const tahapMilestone = milestoneIdxMap.get(i) || null;
                const milestoneUpdated = Boolean(tahapMilestone);
                await (0, database_1.query)(`INSERT INTO bimbingan_log (
             ta_id, nidn, tgl_bimbingan, jam_mulai, jam_selesai, topik, catatan,
             milestone_diperbarui, tahap_milestone, created_at
           )
           VALUES ($1, $2, $3::date, $4::time, $5::time, $6, $7, $8, $9, $10)`, [
                    taId,
                    dosbingNidn,
                    tgl,
                    tpl.jamMulai,
                    tpl.jamSelesai,
                    tpl.topik,
                    tpl.catatan,
                    milestoneUpdated,
                    tahapMilestone,
                    timestampOffset(daysAgo, 16, (sIdx + i) % 50),
                ]);
                seededBimbinganCount++;
            }
        }
        // Sinkronisasi bimbingan_terverifikasi & hari_tanpa_bimbingan di tugas_akhir
        await (0, database_1.query)(`UPDATE tugas_akhir
       SET bimbingan_terverifikasi = GREATEST(
             (SELECT COUNT(*)::int FROM bimbingan_log WHERE ta_id = $1),
             $2
           ),
           hari_tanpa_bimbingan = COALESCE(
             (SELECT GREATEST(0, (CURRENT_DATE - MAX(tgl_bimbingan))::int)
              FROM bimbingan_log WHERE ta_id = $1),
             $3
           )
       WHERE ta_id = $1`, [taId, s.bimbinganCount, s.lastBimbinganDaysAgo]);
    }
    // 9. Action Plans (disesuaikan dengan pemicu risiko tiap mahasiswa)
    for (const s of STUDENTS.filter((st) => st.statusAktif)) {
        const existingAp = await (0, database_1.query)(`SELECT COUNT(*)::int AS cnt FROM action_plan WHERE nim = $1`, [s.nim]);
        if (Number(existingAp.rows[0]?.cnt || 0) > 0)
            continue;
        const plans = [];
        if (s.lastBimbinganDaysAgo > 30 || s.bimbinganCount < 8) {
            plans.push({
                judul: 'Jadwalkan bimbingan TA rutin',
                deskripsi: `Lengkapi minimal 8 sesi bimbingan terverifikasi (saat ini ${s.bimbinganCount}/8 sesi)`,
                tag: s.lastBimbinganDaysAgo > 30 ? 'Prioritas tinggi' : '14 hari',
                tagType: s.lastBimbinganDaysAgo > 30 ? 'danger' : 'warning',
                selesai: s.bimbinganCount >= 8 && s.lastBimbinganDaysAgo <= 14,
            });
        }
        else {
            plans.push({
                judul: 'Pertahankan jadwal bimbingan TA',
                deskripsi: 'Syarat minimal 8 sesi bimbingan telah terpenuhi, siapkan dokumen tahap berikutnya.',
                tag: 'Tercapai',
                tagType: 'success',
                selesai: true,
            });
        }
        if (s.sskm < 100) {
            plans.push({
                judul: 'Lengkapi 100 poin SSKM prodi',
                deskripsi: `Kurang ${100 - s.sskm} poin lagi; ikuti seminar, pelatihan, atau kegiatan kemahasiswaan terverifikasi.`,
                tag: s.sskm < 60 ? 'Segera' : '30 hari',
                tagType: s.sskm < 60 ? 'danger' : 'warning',
                selesai: false,
            });
        }
        if (s.jmlNilaiE > 0) {
            plans.push({
                judul: 'Tuntaskan perbaikan mata kuliah nilai E',
                deskripsi: `Programkan ulang mata kuliah bermasalah: ${s.ketNilaiE}.`,
                tag: 'Wajib lulus',
                tagType: 'danger',
                selesai: false,
            });
        }
        if (s.toefl < 450) {
            plans.push({
                judul: 'Tingkatkan skor TOEFL >= 450',
                deskripsi: `Skor saat ini ${s.toefl}; ikuti kelas persiapan dan ujian ulang di Pusat Bahasa.`,
                tag: 'Prasyarat Yudisium',
                tagType: 'warning',
                selesai: false,
            });
        }
        if (s.statusUkt === 'MENUNGGAK') {
            plans.push({
                judul: 'Selesaikan administrasi status UKT',
                deskripsi: s.memblokir
                    ? 'Status UKT saat ini memblokir pendaftaran ujian/sidang; segera koordinasi dengan BAUK.'
                    : 'Konfirmasi pelunasan administrasi UKT sebelum periode registrasi berikutnya.',
                tag: s.memblokir ? 'Blokir Sidang' : 'Administrasi',
                tagType: s.memblokir ? 'danger' : 'warning',
                selesai: false,
            });
        }
        if (plans.length < 3) {
            plans.push({
                judul: 'Persiapkan berkas Bebas Pustaka & Yudisium',
                deskripsi: 'Pastikan seluruh pinjaman perpustakaan lunas dan dokumen kelulusan lengkap.',
                tag: s.bebasPustaka ? 'Selesai' : 'Pasca-Sidang',
                tagType: s.bebasPustaka ? 'success' : 'warning',
                selesai: s.bebasPustaka,
            });
        }
        for (const p of plans) {
            await (0, database_1.query)(`INSERT INTO action_plan (nim, judul, deskripsi, tag, tag_type, selesai)
         VALUES ($1, $2, $3, $4, $5, $6)`, [s.nim, p.judul, p.deskripsi, p.tag, p.tagType, p.selesai]);
        }
    }
    // 10. Counseling Log selama 1 Tahun Penuh (TW1, TW2, TW3, TW4) untuk SEMUA 5 Doswal & 5 Dosbing
    const currentYear = new Date(Date.now() + 7 * 60 * 60 * 1000).getUTCFullYear();
    const todayStr = dateOffset(0);
    const quarterDates = [
        // TW 1 (Jan - Mar)
        [`${currentYear}-01-22`, `${currentYear}-02-05`],
        [`${currentYear}-02-18`, `${currentYear}-03-04`],
        [`${currentYear}-03-14`, `${currentYear}-03-28`],
        // TW 2 (Apr - Jun)
        [`${currentYear}-04-16`, `${currentYear}-04-30`],
        [`${currentYear}-05-15`, `${currentYear}-05-29`],
        [`${currentYear}-06-12`, `${currentYear}-06-26`],
        // TW 3 (Jul - Sep)
        [`${currentYear}-07-18`, `${currentYear}-08-01`],
        [`${currentYear}-08-20`, `${currentYear}-09-03`],
        [`${currentYear}-09-16`, `${currentYear}-09-30`],
        // TW 4 (Okt - Des)
        [`${currentYear}-10-15`, `${currentYear}-10-29`],
        [`${currentYear}-11-18`, `${currentYear}-12-02`],
        [`${currentYear}-12-10`, `${currentYear}-12-24`],
    ];
    let seededCounselingCount = 0;
    // 10a. Konseling AKADEMIK untuk setiap Dosen Wali di seluruh 4 triwulan
    for (let dIdx = 0; dIdx < DOSWAL_LIST.length; dIdx++) {
        const doswalNidn = DOSWAL_LIST[dIdx].nidn;
        const myStudents = STUDENTS.filter((s) => s.statusAktif && !s.skipRiskScan && s.doswalIdx === dIdx);
        // Sisakan ~25% mahasiswa berisiko yang BELUM dikonseling pada TW terbaru agar laporan Doswal realistis
        const counselingPool = myStudents.filter((_, i) => i < Math.max(4, myStudents.length - 2));
        for (let qIdx = 0; qIdx < quarterDates.length; qIdx++) {
            const [tgl, target] = quarterDates[qIdx];
            if (tgl > todayStr)
                continue;
            const student = counselingPool[(qIdx + dIdx) % counselingPool.length];
            const caseTpl = COUNSELING_AKADEMIK_CASES[(qIdx + dIdx * 3) % COUNSELING_AKADEMIK_CASES.length];
            const res = await (0, database_1.query)(`INSERT INTO counseling_log (nim, nidn, tanggal, target, kendala, rekomendasi, jenis_konseling)
         SELECT $1::varchar, $2::varchar, $3::date, $4::date, $5::text, $6::text, 'AKADEMIK'::varchar
         WHERE NOT EXISTS (
           SELECT 1 FROM counseling_log
           WHERE nim = $1::varchar AND nidn = $2::varchar AND tanggal = $3::date AND jenis_konseling = 'AKADEMIK'
         )
         RETURNING konseling_id`, [student.nim, doswalNidn, tgl, target, caseTpl.kendala, caseTpl.rekomendasi]);
            if (res.rows.length > 0)
                seededCounselingCount++;
        }
    }
    // 10b. Konseling TA untuk setiap Dosen Pembimbing sepanjang 1 tahun
    for (let bIdx = 0; bIdx < DOSBING_LIST.length; bIdx++) {
        const dosbingNidn = DOSBING_LIST[bIdx].nidn;
        const myAdvisees = STUDENTS.filter((s) => s.statusAktif && !s.skipRiskScan && s.dosbingIdx === bIdx);
        const taDates = [
            quarterDates[1],
            quarterDates[4],
            quarterDates[6],
            quarterDates[8],
            quarterDates[10],
            quarterDates[11],
        ];
        for (let tIdx = 0; tIdx < taDates.length; tIdx++) {
            const [tgl, target] = taDates[tIdx];
            if (tgl > todayStr)
                continue;
            const student = myAdvisees[(tIdx + bIdx) % myAdvisees.length];
            const caseTpl = COUNSELING_TA_CASES[(tIdx + bIdx * 2) % COUNSELING_TA_CASES.length];
            const res = await (0, database_1.query)(`INSERT INTO counseling_log (nim, nidn, tanggal, target, kendala, rekomendasi, jenis_konseling)
         SELECT $1::varchar, $2::varchar, $3::date, $4::date, $5::text, $6::text, 'TA'::varchar
         WHERE NOT EXISTS (
           SELECT 1 FROM counseling_log
           WHERE nim = $1::varchar AND nidn = $2::varchar AND tanggal = $3::date AND jenis_konseling = 'TA'
         )
         RETURNING konseling_id`, [student.nim, dosbingNidn, tgl, target, caseTpl.kendala, caseTpl.rekomendasi]);
            if (res.rows.length > 0)
                seededCounselingCount++;
        }
    }
    // 11. Config Rule
    const defaultConfigs = [
        ['BOBOT_TA', 40],
        ['BOBOT_AKADEMIK', 30],
        ['BOBOT_SSKM', 15],
        ['BOBOT_KEUANGAN', 15],
        ['BATAS_KUNING', 40],
        ['BATAS_MERAH', 70],
        ['JADWAL_SCAN', 1],
        ['N_HARI', 3],
        ['M_HARI', 14],
    ];
    for (const [param, val] of defaultConfigs) {
        await (0, database_1.query)(`INSERT INTO config_rule (parameter, nilai) VALUES ($1, $2) ON CONFLICT (parameter) DO NOTHING`, [param, val]);
    }
    // 12. Historical Scan Runs & Risk Scores selama 1 Tahun (12 Scan lintas 3 Semester Akademik)
    const scannedStudents = STUDENTS.filter((s) => s.statusAktif && !s.skipRiskScan);
    const historicalScansRes = await (0, database_1.query)(`SELECT COUNT(*)::int AS cnt FROM scan_run WHERE waktu_mulai < NOW() - INTERVAL '150 days'`);
    const hasHistoricalScans = Number(historicalScansRes.rows[0]?.cnt || 0) > 0;
    const missingRiskRes = await (0, database_1.query)(`SELECT COUNT(*)::int AS cnt
     FROM mahasiswa m
     WHERE m.status_aktif = TRUE
       AND m.nim = ANY($1::varchar[])
       AND NOT EXISTS (SELECT 1 FROM risk_score r WHERE r.nim = m.nim)`, [scannedStudents.map((s) => s.nim)]);
    const hasMissingStudentRisks = Number(missingRiskRes.rows[0]?.cnt || 0) > 0;
    const insertedNotifTargets = [];
    if (!hasHistoricalScans || hasMissingStudentRisks) {
        const scanTimeline = !hasHistoricalScans
            ? [
                { daysAgo: 345, jenis: 'AKHIR', status: 'SELESAI', stepIdx: 0 },
                { daysAgo: 300, jenis: 'TENGAH', status: 'SELESAI', stepIdx: 1 },
                { daysAgo: 265, jenis: 'MANUAL', status: 'SELESAI', stepIdx: 2 },
                { daysAgo: 230, jenis: 'TENGAH', status: 'SELESAI', stepIdx: 3 },
                { daysAgo: 205, jenis: 'ULANG', status: 'GAGAL', stepIdx: 4 }, // 1 simulasi scan gagal
                { daysAgo: 195, jenis: 'AKHIR', status: 'SELESAI', stepIdx: 5 },
                { daysAgo: 155, jenis: 'MANUAL', status: 'SELESAI', stepIdx: 6 },
                { daysAgo: 120, jenis: 'TENGAH', status: 'SELESAI', stepIdx: 7 },
                { daysAgo: 85, jenis: 'MANUAL', status: 'SELESAI', stepIdx: 8 },
                { daysAgo: 50, jenis: 'TENGAH', status: 'SELESAI', stepIdx: 9 },
                { daysAgo: 20, jenis: 'ULANG', status: 'SELESAI', stepIdx: 10 },
                { daysAgo: 0, jenis: 'MANUAL', status: 'SELESAI', stepIdx: 11 }, // pemindaian terbaru
            ]
            : [{ daysAgo: 0, jenis: 'MANUAL', status: 'SELESAI', stepIdx: 11 }];
        const lastScoreByNim = {};
        for (const scan of scanTimeline) {
            const waktuMulai = timestampOffset(scan.daysAgo, 2, 0);
            const waktuSelesai = timestampOffset(scan.daysAgo, 2, 4);
            const scanInsert = await (0, database_1.query)(`INSERT INTO scan_run (jenis, waktu_mulai, waktu_selesai, status, jml_mahasiswa)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING scan_id`, [
                scan.jenis,
                waktuMulai,
                waktuSelesai,
                scan.status,
                scan.status === 'SELESAI' ? scannedStudents.length : 0,
            ]);
            const scanId = Number(scanInsert.rows[0].scan_id);
            if (scan.status !== 'SELESAI')
                continue;
            const progressRatio = scan.stepIdx / 11; // 0.0 (1 tahun lalu) -> 1.0 (hari ini)
            for (const s of scannedStudents) {
                // Simulasikan perubahan kondisi historis selama 1 tahun menuju kondisi terkini (progressRatio = 1)
                const inv = 1 - progressRatio;
                let simHariMacet = s.lastBimbinganDaysAgo;
                let simPresensi = s.presensi;
                let simSskm = s.sskm;
                let simBimbingan = s.bimbinganCount;
                let simUkt = s.statusUkt;
                let simBlokir = s.memblokir;
                if (scan.stepIdx < 11) {
                    if (s.trendProfile === 'MEMBAIK') {
                        simHariMacet = Math.round(s.lastBimbinganDaysAgo + 28 * inv);
                        simPresensi = Math.max(65, Math.round(s.presensi - 12 * inv));
                        simSskm = Math.max(30, Math.round(s.sskm - 35 * inv));
                        simBimbingan = Math.max(1, Math.round(s.bimbinganCount * (0.35 + 0.65 * progressRatio)));
                    }
                    else if (s.trendProfile === 'MEMBURUK') {
                        simHariMacet = Math.max(5, Math.round(s.lastBimbinganDaysAgo * (0.25 + 0.75 * progressRatio)));
                        simPresensi = Math.min(95, Math.round(s.presensi + 16 * inv));
                        simSskm = Math.min(100, Math.round(s.sskm + 15 * inv));
                        if (inv > 0.6 && s.statusUkt === 'MENUNGGAK') {
                            simUkt = 'LUNAS';
                            simBlokir = false;
                        }
                    }
                    else if (s.trendProfile === 'FLUKTUATIF') {
                        const wave = Math.sin(scan.stepIdx * 1.1);
                        simHariMacet = Math.max(4, Math.round(s.lastBimbinganDaysAgo + wave * 12));
                        simPresensi = Math.max(62, Math.min(96, Math.round(s.presensi + wave * 6)));
                    }
                }
                const calc = computeRiskScore({
                    hariMacet: simHariMacet,
                    jmlPerpanjangan: s.jmlPerpanjangan,
                    bimbinganTerverifikasi: simBimbingan,
                    presensi: simPresensi,
                    jmlNilaiE: s.jmlNilaiE,
                    ipk: s.ipk,
                    toefl: s.toefl,
                    sskm: simSskm,
                    statusUkt: simUkt,
                    memblokir: simBlokir,
                    sisaMasaStudi: s.sisaMasaStudi,
                });
                const prevSkor = lastScoreByNim[s.nim] ?? calc.skorTotal;
                const perubahanSkor = calc.skorTotal - prevSkor;
                lastScoreByNim[s.nim] = calc.skorTotal;
                const rInsert = await (0, database_1.query)(`INSERT INTO risk_score (
             scan_id, nim, skor_ta, skor_akademik, skor_sskm, skor_keuangan,
             skor_total, perubahan_skor, status, pemicu_utama, tgl_hitung
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           ON CONFLICT (scan_id, nim) DO NOTHING
           RETURNING risk_id`, [
                    scanId,
                    s.nim,
                    calc.skorTa,
                    calc.skorAkad,
                    calc.skorSskm,
                    calc.skorKeu,
                    calc.skorTotal,
                    perubahanSkor,
                    calc.status,
                    calc.pemicuUtama,
                    waktuSelesai,
                ]);
                if (rInsert.rows.length > 0 &&
                    (calc.status === 'MERAH' || calc.status === 'KUNING') &&
                    (scan.stepIdx === 11 || scan.stepIdx === 9 || scan.stepIdx === 6 || scan.stepIdx === 3)) {
                    insertedNotifTargets.push({
                        riskId: Number(rInsert.rows[0].risk_id),
                        nim: s.nim,
                        nama: s.nama,
                        status: calc.status,
                        skorTotal: calc.skorTotal,
                        pemicuUtama: calc.pemicuUtama,
                        daysAgo: scan.daysAgo,
                    });
                }
            }
        }
    }
    // 13. Notification Log (WhatsApp & Email SMTP Failover selama 1 tahun)
    const existingNotifRes = await (0, database_1.query)(`SELECT COUNT(*)::int AS cnt FROM notification_log`);
    if (Number(existingNotifRes.rows[0]?.cnt || 0) < 10 && insertedNotifTargets.length > 0) {
        const sampleTargets = insertedNotifTargets.slice(0, 60);
        for (let i = 0; i < sampleTargets.length; i++) {
            const t = sampleTargets[i];
            const uid = studentUserIdByNim[t.nim];
            if (!uid)
                continue;
            const message = `Halo ${t.nama}, status risiko kelulusan EWS Anda: ${t.status} (skor ${t.skorTotal}/100). Pemicu: ${t.pemicuUtama}.`;
            const sentAt = timestampOffset(t.daysAgo, 8, (i * 7) % 60);
            // ~83% WhatsApp terkirim langsung, ~17% gagal WA lalu failover Email berhasil
            if (i % 6 === 5) {
                await (0, database_1.query)(`INSERT INTO notification_log (risk_id, penerima_user_id, kanal, isi_pesan, waktu_kirim, status_kirim, jml_percobaan)
           VALUES ($1, $2, 'WHATSAPP', $3, $4, 'GAGAL', 1)`, [t.riskId, uid, message, sentAt]);
                await (0, database_1.query)(`INSERT INTO notification_log (risk_id, penerima_user_id, kanal, isi_pesan, waktu_kirim, status_kirim, jml_percobaan)
           VALUES ($1, $2, 'EMAIL', $3, $4, 'FALLBACK_EMAIL_SENT', 2)`, [t.riskId, uid, message, new Date(sentAt.getTime() + 60 * 1000)]);
            }
            else {
                await (0, database_1.query)(`INSERT INTO notification_log (risk_id, penerima_user_id, kanal, isi_pesan, waktu_kirim, status_kirim, jml_percobaan)
           VALUES ($1, $2, 'WHATSAPP', $3, $4, 'TERKIRIM', 1)`, [t.riskId, uid, message, sentAt]);
            }
        }
    }
    // 14. Escalations (16 kasus kritis: campuran aktif/pending & sudah ditindaklanjuti Kaprodi sepanjang 1 tahun)
    const escalationSeeds = [
        // Kasus AKTIF (belum ditindaklanjuti)
        {
            nim: '19410100004',
            hari: 46,
            pemicu: 'Sisa masa studi 1 sem & bimbingan macet 92 hari',
            keterangan: 'Melewati ambang eskalasi M=14 hari tanpa respons tindak lanjut.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 46,
        },
        {
            nim: '20410100019',
            hari: 41,
            pemicu: '0 sesi bimbingan TA, 3 nilai E & UKT blokir',
            keterangan: 'Kasus multi-pilar kritis memerlukan pemanggilan khusus prodi.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 41,
        },
        {
            nim: '21410100047',
            hari: 35,
            pemicu: 'Belum pernah bimbingan (88 hari) & tunggakan UKT blokir',
            keterangan: 'Belum ada progres Proposal TA sejak awal semester.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 35,
        },
        {
            nim: '21410100030',
            hari: 29,
            pemicu: 'Bimbingan macet 64 hari, 2 nilai E & presensi 66%',
            keterangan: 'Dosen wali telah mengupayakan kontak namun mahasiswa belum hadir konseling.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 29,
        },
        {
            nim: '24410100015',
            hari: 26,
            pemicu: 'Bimbingan macet 58 hari & perpanjangan TA ke-2',
            keterangan: 'Perlu evaluasi kelayakan topik TA dan komitmen jadwal bimbingan.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 26,
        },
        {
            nim: '22410100034',
            hari: 23,
            pemicu: 'Bimbingan macet 55 hari, presensi 62% & UKT blokir',
            keterangan: 'Risiko keterlambatan tinggi pada semester berjalan.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 23,
        },
        {
            nim: '19410100011',
            hari: 21,
            pemicu: 'Sisa masa studi 1 semester & jeda bimbingan 44 hari',
            keterangan: 'Batas studi berakhir semester depan, wajib percepatan Semhas.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 21,
        },
        {
            nim: '20410100027',
            hari: 19,
            pemicu: 'Bimbingan macet 52 hari & sisa masa studi 2 semester',
            keterangan: 'Tahap Sempro tertahan dengan poin SSKM di bawah ambang.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 19,
        },
        {
            nim: '22410100058',
            hari: 17,
            pemicu: 'Presensi 68%, bimbingan macet 49 hari & UKT blokir',
            keterangan: 'Memerlukan mediasi akademik dan pendampingan administrasi BAUK.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 17,
        },
        {
            nim: '20410100041',
            hari: 15,
            pemicu: 'Bimbingan macet 48 hari & presensi 69%',
            keterangan: 'Eskalasi otomatis melewati M=14 hari dari pemindaian terakhir.',
            ditindaklanjuti: false,
            catatanKaprodi: '',
            daysAgo: 15,
        },
        // Kasus SELESAI DITINDAKLANJUTI (sepanjang 1 tahun)
        {
            nim: '24410100007',
            hari: 24,
            pemicu: 'Bimbingan tertunda & poin SSKM kurang',
            keterangan: 'Tindak lanjut eskalasi semester sebelumnya.',
            ditindaklanjuti: true,
            catatanKaprodi: 'Pemanggilan mahasiswa bersama dosen wali; disepakati kontrak bimbingan mingguan dan pendaftaran seminar SSKM.',
            daysAgo: 110,
        },
        {
            nim: '19410100023',
            hari: 32,
            pemicu: 'Batas masa studi semester akhir',
            keterangan: 'Eskalasi percepatan penyelesaian Tugas Akhir.',
            ditindaklanjuti: true,
            catatanKaprodi: 'Disetujui percepatan jadwal Semhas setelah verifikasi 8 bimbingan dan surat pernyataan komitmen.',
            daysAgo: 75,
        },
        {
            nim: '24410100016',
            hari: 20,
            pemicu: 'Sisa masa studi <= 2 semester & revisi TA tertunda',
            keterangan: 'Monitoring khusus prodi untuk angkatan 2020.',
            ditindaklanjuti: true,
            catatanKaprodi: 'Koordinasi dengan dosen pembimbing untuk penyesuaian ruang lingkup implementasi agar lulus tepat waktu.',
            daysAgo: 145,
        },
        {
            nim: '24410100017',
            hari: 18,
            pemicu: 'Tunggakan UKT memblokir registrasi ujian',
            keterangan: 'Eskalasi administrasi keuangan mahasiswa.',
            ditindaklanjuti: true,
            catatanKaprodi: 'Diterbitkan surat rekomendasi pengajuan cicilan UKT ke BAUK agar mahasiswa dapat mengikuti ujian.',
            daysAgo: 62,
        },
        {
            nim: '20410100035',
            hari: 22,
            pemicu: 'Jeda bimbingan 38 hari pada tahap Bimbingan',
            keterangan: 'Eskalasi triwulan II.',
            ditindaklanjuti: true,
            catatanKaprodi: 'Dilakukan mediasi pembimbingan dan penjadwalan ulang target Semhas; mahasiswa kini aktif kembali.',
            daysAgo: 190,
        },
        {
            nim: '23410100033',
            hari: 16,
            pemicu: 'Nilai E prasyarat & tunggakan UKT blokir',
            keterangan: 'Eskalasi dini semester berjalan.',
            ditindaklanjuti: true,
            catatanKaprodi: 'Mahasiswa dijadwalkan konseling orang tua dan diarahkan mengulang mata kuliah prasyarat di semester pendek.',
            daysAgo: 38,
        },
    ];
    for (const esc of escalationSeeds) {
        const createdAt = timestampOffset(esc.daysAgo, 10, 15);
        const updatedAt = esc.ditindaklanjuti ? timestampOffset(Math.max(1, esc.daysAgo - 4), 14, 30) : null;
        await (0, database_1.query)(`INSERT INTO escalations (nim, hari, pemicu, keterangan, ditindaklanjuti, catatan_kaprodi, created_at, updated_at)
       SELECT $1::varchar, $2::integer, $3::varchar, $4::varchar, $5::boolean, $6::text, $7::timestamp, $8::timestamp
       WHERE NOT EXISTS (
         SELECT 1 FROM escalations WHERE nim = $1::varchar AND pemicu = $3::varchar
       )`, [
            esc.nim,
            esc.hari,
            esc.pemicu,
            esc.keterangan,
            esc.ditindaklanjuti,
            esc.catatanKaprodi,
            createdAt,
            updatedAt,
        ]);
    }
    // 15. Audit Log (41 entri realistis sepanjang 1 tahun, append-only safe)
    const existingAuditRes = await (0, database_1.query)(`SELECT COUNT(*)::int AS cnt FROM audit_log WHERE waktu < NOW() - INTERVAL '60 days'`);
    if (Number(existingAuditRes.rows[0]?.cnt || 0) === 0) {
        const auditEntries = [
            { daysAgo: 345, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (AKHIR) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Scheduler', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 330, hour: 9, username: 'sekpim', kategori: 'Konfigurasi', aktivitas: 'Penetapan awal bobot 4 pilar (40/30/15/15) & ambang eskalasi (N=3, M=14)', kanal: 'Panel Sekretaris Pimpinan', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 318, hour: 10, username: 'doswal', kategori: 'Konseling', aktivitas: 'Dosen wali mencatat konseling AKADEMIK triwulan I untuk Michael Christopher (24410100007)', kanal: 'DOSEN_WALI', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 300, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (TENGAH) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Scheduler', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 295, hour: 8, username: 'Sistem', kategori: 'Notifikasi', aktivitas: 'Pengiriman peringatan risiko WhatsApp batch semester genap (91% terkirim)', kanal: 'WhatsApp API', status: 'Terkirim', badgeType: 'success' },
            { daysAgo: 280, hour: 13, username: 'dosbing', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan Proposal untuk Bagus Tilas Mahasiswa (26410105001)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 265, hour: 11, username: 'sekpim', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (MANUAL) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Panel Sekretaris Pimpinan', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 250, hour: 14, username: 'doswal.diana', kategori: 'Konseling', aktivitas: 'Dosen wali mencatat konseling AKADEMIK untuk Farrel Endra A. (24410100016)', kanal: 'DOSEN_WALI', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 230, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (TENGAH) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Scheduler', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 218, hour: 15, username: 'dosbing2', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan & pembaruan milestone Sempro untuk Olivia Tanuwijaya (22410100018)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 205, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: 'Pemindaian ulang terjadwal terhenti karena timeout sinkronisasi SIAKAD', kanal: 'Scheduler', status: 'Gagal', badgeType: 'danger' },
            { daysAgo: 195, hour: 3, username: 'sekpim', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (AKHIR) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Panel Sekretaris Pimpinan', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 190, hour: 10, username: 'kaprodi.si', kategori: 'Eskalasi', aktivitas: 'Kaprodi menindaklanjuti eskalasi Intan Permata Sari (20410100035)', kanal: 'KAPRODI', status: 'Ditindaklanjuti', badgeType: 'success' },
            { daysAgo: 175, hour: 9, username: 'doswal.arif', kategori: 'Konseling', aktivitas: 'Dosen wali mencatat konseling AKADEMIK untuk Reza Pahlevi (22410100034)', kanal: 'DOSEN_WALI', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 162, hour: 16, username: 'Sistem', kategori: 'Notifikasi', aktivitas: 'Failover Email SMTP aktif untuk 3 notifikasi WhatsApp gagal', kanal: 'Email SMTP', status: 'Failover', badgeType: 'warning' },
            { daysAgo: 155, hour: 11, username: 'sekpim', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (MANUAL) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Panel Sekretaris Pimpinan', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 145, hour: 14, username: 'kaprodi.si', kategori: 'Eskalasi', aktivitas: 'Kaprodi menindaklanjuti eskalasi Farrel Endra A. (24410100016)', kanal: 'KAPRODI', status: 'Ditindaklanjuti', badgeType: 'success' },
            { daysAgo: 132, hour: 10, username: 'dosbing3', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan Semhas untuk Bayu Setiawan Putra (21410100009)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 120, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (TENGAH) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Scheduler', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 110, hour: 15, username: 'kaprodi.si', kategori: 'Eskalasi', aktivitas: 'Kaprodi menindaklanjuti eskalasi Michael Christopher (24410100007)', kanal: 'KAPRODI', status: 'Ditindaklanjuti', badgeType: 'success' },
            { daysAgo: 98, hour: 9, username: 'doswal.sinta', kategori: 'Konseling', aktivitas: 'Dosen wali mencatat konseling AKADEMIK untuk Galih Ramadhan (20410100019)', kanal: 'DOSEN_WALI', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 90, hour: 13, username: 'sekpim', kategori: 'Konfigurasi', aktivitas: 'Verifikasi berkala jadwal pemindaian otomatis (Tengah & akhir semester)', kanal: 'Panel Sekretaris Pimpinan', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 85, hour: 10, username: 'sekpim', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (MANUAL) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Panel Sekretaris Pimpinan', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 75, hour: 11, username: 'kaprodi.si', kategori: 'Eskalasi', aktivitas: 'Kaprodi menindaklanjuti eskalasi Dwi Cahyo Nugroho (19410100023)', kanal: 'KAPRODI', status: 'Ditindaklanjuti', badgeType: 'success' },
            { daysAgo: 68, hour: 14, username: 'dosbing4', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan & update milestone Yudisium untuk Citra Ayu Lestari (21410100014)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 62, hour: 15, username: 'kaprodi.si', kategori: 'Eskalasi', aktivitas: 'Kaprodi menindaklanjuti eskalasi Rafi Firdaus F. (24410100017)', kanal: 'KAPRODI', status: 'Ditindaklanjuti', badgeType: 'success' },
            { daysAgo: 55, hour: 11, username: 'Sistem', kategori: 'Sistem', aktivitas: 'Login gagal 3 kali berturut-turut untuk kredensial "20410100019" (kata sandi salah)', kanal: 'Auth', status: 'Gagal', badgeType: 'warning' },
            { daysAgo: 50, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (TENGAH) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Scheduler', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 44, hour: 10, username: 'doswal.budi', kategori: 'Konseling', aktivitas: 'Dosen wali mencatat konseling AKADEMIK untuk Fikri Alamsyah (20410100027)', kanal: 'DOSEN_WALI', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 38, hour: 14, username: 'kaprodi.si', kategori: 'Eskalasi', aktivitas: 'Kaprodi menindaklanjuti eskalasi Danang Tri Atmaja (23410100033)', kanal: 'KAPRODI', status: 'Ditindaklanjuti', badgeType: 'success' },
            { daysAgo: 31, hour: 9, username: 'dosbing5', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan final untuk Gita Savitri Maharani (21410100036)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 25, hour: 16, username: 'kaprodi.si', kategori: 'Sistem', aktivitas: 'Ekspor Laporan Eksekutif Kesehatan KTW & Bottleneck TA (PDF)', kanal: 'KAPRODI', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 20, hour: 2, username: 'Sistem', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (ULANG) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Scheduler', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 14, hour: 13, username: 'doswal', kategori: 'Konseling', aktivitas: 'Dosen wali mencatat konseling AKADEMIK triwulan IV untuk Novian Ardi Z. (24410100013)', kanal: 'DOSEN_WALI', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 10, hour: 10, username: 'dosbing', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan & evaluasi hasil untuk Salsa Bila Khairunnisa (22410100040)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 7, hour: 15, username: 'Sistem', kategori: 'Notifikasi', aktivitas: 'Pengiriman notifikasi peringatan dini batch mingguan selesai (WhatsApp + Email failover)', kanal: 'WhatsApp API', status: 'Terkirim', badgeType: 'success' },
            { daysAgo: 5, hour: 11, username: 'dosbing2', kategori: 'Bimbingan TA', aktivitas: 'Dosen Pembimbing mencatat bimbingan Sidang untuk Aulia Rahma Fadilah (21410100002)', kanal: 'DOSBING_TA', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 3, hour: 14, username: 'doswal.diana', kategori: 'Sistem', aktivitas: 'Unduh Laporan Konseling Triwulan IV Dosen Wali (PDF)', kanal: 'DOSEN_WALI', status: 'Berhasil', badgeType: 'success' },
            { daysAgo: 2, hour: 9, username: 'Sistem', kategori: 'Sistem', aktivitas: 'Akun 19410100004 dikunci 15 menit setelah 5 kali gagal login', kanal: 'Auth', status: 'Terkunci', badgeType: 'danger' },
            { daysAgo: 1, hour: 16, username: 'sekpim', kategori: 'Konfigurasi', aktivitas: 'Konfigurasi parameter EWS diperbarui (9 parameter aktif diverifikasi)', kanal: 'Panel Sekretaris Pimpinan', status: 'Tercatat', badgeType: 'success' },
            { daysAgo: 0, hour: 8, username: 'sekpim', kategori: 'Pemindaian', aktivitas: `Pemindaian risiko (MANUAL) selesai • ${scannedStudents.length} mahasiswa diproses`, kanal: 'Panel Sekretaris Pimpinan', status: 'Berhasil', badgeType: 'success' },
        ];
        for (const a of auditEntries) {
            const uid = userIdByUsername[a.username] || null;
            await (0, database_1.query)(`INSERT INTO audit_log (user_id, username, kategori, aktivitas, kanal, status, badge_type, waktu)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [uid, a.username, a.kategori, a.aktivitas, a.kanal, a.status, a.badgeType, timestampOffset(a.daysAgo, a.hour, 10)]);
        }
    }
    logger_util_1.logger.info('================================================================');
    logger_util_1.logger.info('Seeding komprehensif 1 tahun database EWS selesai!');
    logger_util_1.logger.info(`  - Mahasiswa        : ${STUDENTS.length} (${scannedStudents.length} aktif dipindai, 1 belum dipindai [mhs.baru], 2 nonaktif)`);
    logger_util_1.logger.info(`  - Dosen Wali       : ${DOSWAL_LIST.length} (${DOSWAL_LIST.map((d) => d.username).join(', ')})`);
    logger_util_1.logger.info(`  - Dosen Pembimbing : ${DOSBING_LIST.length} (${DOSBING_LIST.map((d) => d.username).join(', ')})`);
    logger_util_1.logger.info(`  - Kaprodi          : 1 (${KAPRODI_ACCOUNT.username})`);
    logger_util_1.logger.info(`  - Admin / Sekpim   : 1 (sekpim)`);
    logger_util_1.logger.info(`  - Bimbingan baru   : ${seededBimbinganCount} sesi (dengan jam_mulai - jam_selesai)`);
    logger_util_1.logger.info(`  - Konseling baru   : ${seededCounselingCount} sesi (4 triwulan penuh)`);
    logger_util_1.logger.info('  - Password semua akun demo: password123');
    logger_util_1.logger.info('================================================================');
}
seedData()
    .then(() => process.exit(0))
    .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
});
