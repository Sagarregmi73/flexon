import { Router } from 'express';
import {
    getAllRoles,
    getAllPermissions,
    createRole,
    updateRole,
    deleteRole,
    assignPermissionsToRole,
    getAllUsers,
    updateUserRole,
    deactivateUser,
    getAllSellers,
    removeSeller,
    getSellerApplications,
    approveSellerApplication,
} from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate, requireRole('admin'));

// Role management
router.get('/roles', getAllRoles);
router.post('/roles', createRole);
router.put('/roles/:id', updateRole);
router.delete('/roles/:id', deleteRole);
router.put('/roles/:id/permissions', assignPermissionsToRole);

// Permission management
router.get('/permissions', getAllPermissions);

// User management
router.get('/users', getAllUsers);
router.put('/users/:userId/role', updateUserRole);
router.put('/users/:userId/deactivate', deactivateUser);

// Seller management
router.get('/sellers', getAllSellers);
router.delete('/sellers/:sellerId', removeSeller);

// Seller application management
router.get('/seller-applications', getSellerApplications);
router.post('/seller-applications/:id/approve', approveSellerApplication);

export default router;
