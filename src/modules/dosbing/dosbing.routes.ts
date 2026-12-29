import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { DosbingController } from './dosbing.controller';

const router = Router();
router.use(authenticate, requireRoles('DOSBING_TA'));
router.get('/mahasiswa', DosbingController.getAdvisees);
router.get('/bimbingan', DosbingController.getAdviseeBimbinganHistory);
router.post('/bimbingan', DosbingController.createBimbingan);
router.get('/bimbingan/:nim/kartu-bimbingan/pdf', DosbingController.downloadKartuBimbingan);
router.get('/bimbingan/:nim', DosbingController.getBimbinganHistory);
router.get('/report/pdf', DosbingController.downloadIntegratedReport);
router.post('/counseling', DosbingController.createCounseling);

export default router;
