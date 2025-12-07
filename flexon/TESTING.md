# Setup & Testing Guide

## Prerequisites
- Node.js 18+
- Docker Desktop (running)
- PostgreSQL, MongoDB, Redis (via Docker)

## Quick Start

### 1. Start Databases
```bash
# From project root
docker-compose up -d
```

### 2. Setup Backend
```bash
cd server

# Install dependencies (if not done)
npm install

# Initialize database schema
npm run init-db

# Start development server
npm run dev
```
Backend runs on `http://localhost:5000`

### 3. Setup Frontend
```bash
cd client

# Install dependencies (if not done)
npm install

# Create environment file
# Create file: .env.local
# Add: NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Start development server  
npm run dev
```
Frontend runs on `http://localhost:3000`

## Testing the Application

### 1. Register an Account
- Go to `http://localhost:3000`
- Click "Become a Seller" or navigate to auth
- Register with email/password

### 2. Become a Seller (Optional)
- Navigate to `/sellers/register`
- Fill in business information
- Wait for admin approval (or manually approve in database)

### 3. Add Products (as Seller)
```bash
# Approve seller in database if needed
# Use Postman or curl to hit:
POST http://localhost:5000/api/products
Headers: Authorization: Bearer YOUR_TOKEN
Body: {
  "name": "Test Product",
  "description": "A great product",
  "price": 29.99,
  "stockQuantity": 100,
  "category": "Electronics"
}
```

### 4. Browse & Shop (as Buyer)
- Visit `/products` - Browse all products
- Click product - View details
- Click "Add to Cart" - Add items
- Visit `/cart` - View cart
- Click "Proceed to Checkout"
- Fill shipping info
- Place order
- Visit `/orders` - View order history

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get profile (protected)

### Products
- `GET /api/products` - List products (public)
- `GET /api/products/:id` - Get product (public)
- `POST /api/products` - Create product (seller)
- `PUT /api/products/:id` - Update product (seller)
- `DELETE /api/products/:id` - Delete product (seller)

### Cart
- `GET /api/cart` - Get cart (authenticated)
- `POST /api/cart/add` - Add to cart
- `PUT /api/cart/:productId` - Update quantity
- `DELETE /api/cart/:productId` - Remove item

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders/my-orders` - Get user orders
- `GET /api/orders/:id` - Get order details

## Common Issues

### Docker not running
```bash
# Start Docker Desktop first, then:
docker-compose up -d
```

### Database connection errors
```bash
# Check if containers are running
docker ps

# Restart containers
docker-compose restart
```

### Port already in use
```bash
# Kill process on port 5000
# Windows: netstat -ano | findstr :5000
# Then: taskkill /PID <PID> /F

# Or change PORT in server/.env
```

## Project Status

✅ **Working Features:**
- User authentication (register/login)
- Product catalog (browse, search, filter)
- Shopping cart (add, update, remove)
- Checkout & order creation
- Order management

❌ **Not Implemented (Future):**
- Real payment gateways (Stripe, eSewa)
- File uploads for product images
- Email/SMS notifications
- Seller dashboard UI
- Returns & refunds
- Reviews & ratings
