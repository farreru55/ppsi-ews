import { Router } from 'express';
import { AuditController } from './audit.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';

const router = Router();

router.get('/', authenticate, requireRoles('SEKRETARIS_PIMPINAN'), AuditController.getAuditLogs);
router.get('/health', authenticate, requireRoles('SEKRETARIS_PIMPINAN'), AuditController.getSystemHealth);

export default router;
