import { pgPool } from '../config/database';
import logger from '../utils/logger';

export interface Role {
    id: string;
    name: string;
    description: string | null;
    is_system_role: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface CreateRoleInput {
    name: string;
    description?: string;
    permissionIds?: string[];
}

class RoleRepository {
    /**
     * Get all roles
     */
    async getAllRoles(): Promise<Role[]> {
        const result = await pgPool.query(
            'SELECT * FROM roles ORDER BY is_system_role DESC, created_at ASC'
        );
        return result.rows;
    }

    /**
     * Get role by ID
     */
    async getRoleById(id: string): Promise<Role | null> {
        const result = await pgPool.query(
            'SELECT * FROM roles WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Get role by name
     */
    async getRoleByName(name: string): Promise<Role | null> {
        const result = await pgPool.query(
            'SELECT * FROM roles WHERE name = $1',
            [name]
        );
        return result.rows[0] || null;
    }

    /**
     * Create a new role
     */
    async createRole(data: CreateRoleInput): Promise<Role> {
        const client = await pgPool.connect();
        try {
            await client.query('BEGIN');

            // Create role
            const roleResult = await client.query(
                `INSERT INTO roles (name, description, is_system_role)
                 VALUES ($1, $2, $3)
                 RETURNING *`,
                [data.name, data.description || null, false]
            );

            const role = roleResult.rows[0];

            // Assign permissions if provided
            if (data.permissionIds && data.permissionIds.length > 0) {
                for (const permissionId of data.permissionIds) {
                    await client.query(
                        `INSERT INTO role_permissions (role_id, permission_id)
                         VALUES ($1, $2)
                         ON CONFLICT DO NOTHING`,
                        [role.id, permissionId]
                    );
                }
            }

            await client.query('COMMIT');
            logger.info(`Role created: ${role.name}`);
            return role;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * Update role
     */
    async updateRole(id: string, data: Partial<CreateRoleInput>): Promise<Role | null> {
        const result = await pgPool.query(
            `UPDATE roles 
             SET name = COALESCE($1, name),
                 description = COALESCE($2, description)
             WHERE id = $3 AND is_system_role = false
             RETURNING *`,
            [data.name, data.description, id]
        );
        return result.rows[0] || null;
    }

    /**
     * Delete role
     */
    async deleteRole(id: string): Promise<boolean> {
        const result = await pgPool.query(
            'DELETE FROM roles WHERE id = $1 AND is_system_role = false',
            [id]
        );
        return result.rowCount ? result.rowCount > 0 : false;
    }

    /**
     * Get role permissions
     */
    async getRolePermissions(roleId: string): Promise<any[]> {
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
     * Assign permissions to role
     */
    async assignPermissions(roleId: string, permissionIds: string[]): Promise<void> {
        const client = await pgPool.connect();
        try {
            await client.query('BEGIN');

            // Clear existing permissions
            await client.query(
                'DELETE FROM role_permissions WHERE role_id = $1',
                [roleId]
            );

            // Add new permissions
            for (const permissionId of permissionIds) {
                await client.query(
                    `INSERT INTO role_permissions (role_id, permission_id)
                     VALUES ($1, $2)`,
                    [roleId, permissionId]
                );
            }

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * Remove permission from role
     */
    async removePermission(roleId: string, permissionId: string): Promise<void> {
        await pgPool.query(
            'DELETE FROM role_permissions WHERE role_id = $1 AND permission_id = $2',
            [roleId, permissionId]
        );
    }
}

export default new RoleRepository();
