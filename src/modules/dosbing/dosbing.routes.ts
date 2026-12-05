import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { DosbingController } from './dosbing.controller';

const router = Router();
router.use(authenticate, requireRoles('DOSBING_TA'));
router.get('/mahasiswa', DosbingController.getAdvisees);
router.get('/bimbingan', DosbingController.getAdviseeBimbinganHistory);
router.post('/bimbingan', DosbingController.createBimbingan);
router.get('/bimbingan/:nim', DosbingController.getBimbinganHistory);
router.post('/counseling', DosbingController.createCounseling);

export default router;
