import { pgPool } from '../config/database';

export interface Permission {
    id: string;
    resource: string;
    action: string;
    description: string | null;
    created_at: Date;
}

class PermissionRepository {
    /**
     * Get all permissions
     */
    async getAllPermissions(): Promise<Permission[]> {
        const result = await pgPool.query(
            'SELECT * FROM permissions ORDER BY resource, action'
        );
        return result.rows;
    }

    /**
     * Get permissions by role ID
     */
    async getPermissionsByRole(roleId: string): Promise<Permission[]> {
        const result = await pgPool.query(
            `SELECT p.* FROM permissions p
             JOIN role_permissions rp ON p.id = rp.permission_id
             WHERE rp.role_id = $1
             ORDER BY p.resource, p.action`,
            [roleId]
        );
        return result.rows;
    }

    /**
     * Get permissions by role name
     */
    async getPermissionsByRoleName(roleName: string): Promise<Permission[]> {
        const result = await pgPool.query(
            `SELECT p.* FROM permissions p
             JOIN role_permissions rp ON p.id = rp.permission_id
             JOIN roles r ON r.id = rp.role_id
             WHERE r.name = $1
             ORDER BY p.resource, p.action`,
            [roleName]
        );
        return result.rows;
    }

    /**
     * Create a new permission
     */
    async createPermission(resource: string, action: string, description?: string): Promise<Permission> {
        const result = await pgPool.query(
            `INSERT INTO permissions (resource, action, description)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [resource, action, description || null]
        );
        return result.rows[0];
    }

    /**
     * Check if user has permission
     */
    async userHasPermission(userId: string, resource: string, action: string): Promise<boolean> {
        const result = await pgPool.query(
            `SELECT EXISTS (
                SELECT 1 FROM permissions p
                JOIN role_permissions rp ON p.id = rp.permission_id
                JOIN roles r ON r.id = rp.role_id
                JOIN users u ON u.role = r.name
                WHERE u.id = $1 AND p.resource = $2 AND p.action = $3
            ) AS has_permission`,
            [userId, resource, action]
        );
        return result.rows[0]?.has_permission || false;
    }

    /**
     * Get all user permissions
     */
    async getUserPermissions(userId: string): Promise<Permission[]> {
        const result = await pgPool.query(
            `SELECT DISTINCT p.* FROM permissions p
             JOIN role_permissions rp ON p.id = rp.permission_id
             JOIN roles r ON r.id = rp.role_id
             JOIN users u ON u.role = r.name
             WHERE u.id = $1
             ORDER BY p.resource, p.action`,
            [userId]
        );
        return result.rows;
    }
}

export default new PermissionRepository();
