import { Router } from 'express';
import {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
} from '../controllers/category.controller';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';

const router = Router();

// Public routes
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);

// Protected routes - require category permissions
router.post(
    '/',
    authenticate,
    requirePermission({ resource: 'category', action: 'create' }),
    createCategory
);

router.put(
    '/:id',
    authenticate,
    requirePermission({ resource: 'category', action: 'update' }),
    updateCategory
);

router.delete(
    '/:id',
    authenticate,
    requirePermission({ resource: 'category', action: 'delete' }),
    deleteCategory
);

export default router;
