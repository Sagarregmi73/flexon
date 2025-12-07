-- Roles Table
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    is_system_role BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Permissions Table
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource VARCHAR(100) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(resource, action)
);

-- Role Permissions Junction Table
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(role_id, permission_id)
);

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Update products table to add category relationship
ALTER TABLE products ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES categories(id) ON DELETE SET NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);

-- Triggers
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default roles
INSERT INTO roles (name, description, is_system_role) VALUES
    ('customer', 'Regular customer who can browse and purchase products', true),
    ('seller', 'Seller who can manage products and view orders', true),
    ('admin', 'Super administrator with full system access', true)
ON CONFLICT (name) DO NOTHING;

-- Insert permissions
INSERT INTO permissions (resource, action, description) VALUES
    -- Product permissions
    ('product', 'create', 'Create new products'),
    ('product', 'read', 'View products'),
    ('product', 'update', 'Update product details'),
    ('product', 'delete', 'Delete products'),
    ('product', 'manage_own', 'Manage own products only'),
    ('product', 'manage_all', 'Manage all products'),
    
    -- Category permissions
    ('category', 'create', 'Create categories'),
    ('category', 'read', 'View categories'),
    ('category', 'update', 'Update categories'),
    ('category', 'delete', 'Delete categories'),
    
    -- Order permissions
    ('order', 'create', 'Create orders'),
    ('order', 'read', 'View orders'),
    ('order', 'update', 'Update order status'),
    ('order', 'cancel', 'Cancel orders'),
    ('order', 'view_own', 'View own orders'),
    ('order', 'view_all', 'View all orders'),
    ('order', 'view_seller_orders', 'View orders for own products'),
    
    -- User permissions
    ('user', 'read', 'View user details'),
    ('user', 'update', 'Update user details'),
    ('user', 'delete', 'Delete users'),
    ('user', 'manage_roles', 'Manage user roles'),
    ('user', 'view_all', 'View all users'),
    
    -- Seller permissions
    ('seller', 'register', 'Register as seller'),
    ('seller', 'approve', 'Approve seller applications'),
    ('seller', 'view_dashboard', 'View seller dashboard'),
    ('seller', 'view_analytics', 'View sales analytics'),
    
    -- Role permissions
    ('role', 'create', 'Create custom roles'),
    ('role', 'read', 'View roles'),
    ('role', 'update', 'Update roles'),
    ('role', 'delete', 'Delete roles'),
    ('role', 'assign_permissions', 'Assign permissions to roles'),
    
    -- Cart permissions
    ('cart', 'create', 'Add items to cart'),
    ('cart', 'read', 'View cart'),
    ('cart', 'update', 'Update cart items'),
    ('cart', 'delete', 'Remove items from cart')
ON CONFLICT (resource, action) DO NOTHING;

-- Assign permissions to customer role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'customer' AND p.resource IN ('product', 'order', 'cart', 'category', 'user', 'seller')
AND p.action IN ('read', 'create', 'view_own', 'register', 'update')
AND NOT (p.resource = 'user' AND p.action = 'update')
ON CONFLICT DO NOTHING;

-- Assign permissions to seller role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'seller' AND (
    (p.resource = 'product' AND p.action IN ('create', 'read', 'update', 'delete', 'manage_own')) OR
    (p.resource = 'category' AND p.action IN ('create', 'read', 'update', 'delete')) OR
    (p.resource = 'order' AND p.action IN ('read', 'update', 'view_seller_orders')) OR
    (p.resource = 'seller' AND p.action IN ('view_dashboard', 'view_analytics')) OR
    (p.resource = 'cart' AND p.action = 'read') OR
    (p.resource = 'user' AND p.action IN ('read', 'update'))
)
ON CONFLICT DO NOTHING;

-- Assign all permissions to admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'admin'
ON CONFLICT DO NOTHING;

-- Add foreign key reference from users to roles (deferred to avoid circular dependency)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_users_roles') THEN
        ALTER TABLE users
        ADD CONSTRAINT fk_users_roles
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE SET NULL;
    END IF;
END $$;
