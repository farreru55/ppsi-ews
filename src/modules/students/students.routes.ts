import { Router } from 'express';
import { StudentsController } from './students.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { checkStudentScope } from '../../middlewares/scope.middleware';

const router = Router();

// Endpoint Mahasiswa me
router.get('/me/risk', authenticate, requireRoles('MAHASISWA'), StudentsController.getMeRisk);
router.get('/me/report/pdf', authenticate, requireRoles('MAHASISWA'), StudentsController.downloadMyReport);
router.get('/me/kartu-bimbingan/pdf', authenticate, requireRoles('MAHASISWA'), StudentsController.downloadMyKartuBimbingan);

// Endpoint Advisees & Counseling untuk Dosen Wali & Dosbing TA
router.get('/advisees', authenticate, requireRoles('DOSEN_WALI'), StudentsController.getAdvisees);
router.get('/counseling', authenticate, requireRoles('DOSEN_WALI', 'KAPRODI', 'SEKRETARIS_PIMPINAN'), StudentsController.getCounselingLogs);

// Endpoint Mahasiswa berdasarkan ID (NIM) dengan validasi scoping RBAC (BRL-13)
router.get('/:id/risk', authenticate, checkStudentScope, StudentsController.getStudentRisk);
router.get('/:id/milestones', authenticate, checkStudentScope, StudentsController.getStudentMilestones);
router.post(
  '/:id/counseling',
  authenticate,
  requireRoles('DOSEN_WALI'),
  checkStudentScope,
  StudentsController.createCounseling
);

export default router;
