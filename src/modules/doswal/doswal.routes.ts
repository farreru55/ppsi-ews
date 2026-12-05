import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { DoswalController } from './doswal.controller';

const router = Router();

router.get('/laporan-konseling', authenticate, requireRoles('DOSEN_WALI'), DoswalController.getCounselingReport);
router.get('/laporan-konseling/pdf', authenticate, requireRoles('DOSEN_WALI'), DoswalController.downloadCounselingReport);

export default router;
