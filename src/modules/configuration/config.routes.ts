import { Router } from 'express';
import { ConfigController } from './config.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';

const router = Router();

router.get('/', authenticate, requireRoles('SEKRETARIS_PIMPINAN', 'KAPRODI'), ConfigController.getConfig);
router.put('/', authenticate, requireRoles('SEKRETARIS_PIMPINAN'), ConfigController.updateConfig);

export default router;
