# Flexon E-commerce Platform

A full-stack e-commerce marketplace built with Next.js, Express, PostgreSQL, MongoDB, and Redis.

## Features

### ✅ Implemented (Ready to Test)
- **User Authentication** - Register, login with JWT tokens
- **Product Catalog** - Browse, search, filter products by category/price
- **Shopping Cart** - Add/remove items, update quantities
- **Checkout Flow** - Shipping information, payment method selection
- **Order Management** - Create orders, view order history
- **Seller System** - Register as seller, create products (with approval)
- **Multi-database** - PostgreSQL for relational data, MongoDB for flexible data, Redis for caching

### 🚧 Not Implemented (Future)
- Payment gateway integration (Stripe, eSewa, Khalti)
- Product image uploads
- Email/SMS notifications
- Seller dashboard UI
- Returns & refunds
- Product reviews & ratings

## Tech Stack

**Frontend:**
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Redux Toolkit (configured, not fully used)

**Backend:**
- Node.js + Express
- TypeScript
- PostgreSQL (main database)
- MongoDB (flexible data)
- Redis (caching)
- JWT Authentication
- Winston (logging)
- Zod (validation)

## Quick Start

See [TESTING.md](./TESTING.md) for detailed setup instructions.

```bash
# 1. Start databases
docker-compose up -d

# 2. Setup backend
cd server
npm install
npm run init-db
npm run dev

# 3. Setup frontend (in new terminal)
cd client
npm install
# Create .env.local with: NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm run dev
```

Visit `http://localhost:3000`

## Project Structure

```
flexon/
├── client/               # Next.js frontend
│   ├── src/
│   │   ├── app/         # Pages (products, cart, checkout, orders)
│   │   ├── components/  # Reusable components
│   │   ├── lib/         # API clients
│   │   └── types/       # TypeScript types
│   └── package.json
├── server/              # Express backend
│   ├── src/
│   │   ├── config/      # Database, Redis config
│   │   ├── controllers/ # Route controllers
│   │   ├── database/    # SQL schemas
│   │   ├── middleware/  # Auth, error handling
│   │   ├── repositories/# Data access layer
│   │   ├── routes/      # API routes
│   │   ├── utils/       # JWT, logging, password utils
│   │   └── validators/  # Zod schemas
│   └── package.json
├── docker-compose.yml   # Postgres, MongoDB, Redis
└── TESTING.md          # Setup guide
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get profile

### Products
- `GET /api/products` - List products (with filters)
- `GET /api/products/:id` - Get product
- `POST /api/products` - Create product (seller)
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Cart
- `GET /api/cart` - Get cart
- `POST /api/cart/add` - Add to cart
- `PUT /api/cart/:productId` - Update quantity
- `DELETE /api/cart/:productId` - Remove item

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders/my-orders` - Get user orders
- `GET /api/orders/:id` - Get order details

### Sellers
- `POST /api/sellers/register` - Register as seller
- `GET /api/sellers/profile` - Get seller profile
- `PUT /api/sellers/:id/approve` - Approve seller (admin)

## Development Status

**Current Progress: ~60% Complete**

This is an MVP with core e-commerce functionality. Perfect for testing the complete flow from browsing products to placing orders.

## License

MIT
