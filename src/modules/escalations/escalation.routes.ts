import { Router } from 'express';
import { EscalationController } from './escalation.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRoles('DOSEN_WALI', 'DOSBING_TA', 'KAPRODI', 'SEKRETARIS_PIMPINAN'),
  EscalationController.getEscalations
);

router.patch(
  '/:id',
  authenticate,
  requireRoles('DOSEN_WALI', 'KAPRODI', 'SEKRETARIS_PIMPINAN'),
  EscalationController.updateEscalation
);

export default router;
