# Flexon Server

Backend API for the Flexon E-commerce Platform.

## Features

- **Authentication**: JWT-based authentication with access and refresh tokens
- **Database**: PostgreSQL for relational data, MongoDB for flexible data, Redis for caching
- **Security**: Helmet, CORS, bcrypt password hashing
- **Logging**: Winston for structured logging
- **Validation**: Zod for request validation
- **Architecture**: Repository pattern for data access

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL, MongoDB, Redis (via Docker Compose)

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Databases

```bash
# From project root
docker-compose up -d
```

### 3. Initialize Database Schema

```bash
npm run init-db
```

npm run init-db
npm run seed-admin
npm run dev

### 4. Start Development Server

```bash
npm run dev
```

The server will run on `http://localhost:5000`.

## Environment Variables

Create a `.env` file in the server directory:

```env
PORT=5000
NODE_ENV=development
POSTGRES_URI=postgresql://postgres:postgres@localhost:5432/flexon
MONGO_URI=mongodb://admin:password@localhost:27017/flexon?authSource=admin
REDIS_URI=redis://localhost:6379
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/profile` - Get user profile (protected)

### Health Check

- `GET /health` - Server health status

## Project Structure

```
src/
├── config/         # Configuration files (database, redis)
├── controllers/    # Route controllers
├── database/       # Database schemas and init scripts
├── middleware/     # Express middleware (auth, error)
├── models/         # MongoDB models (if needed)
├── repositories/   # Data access layer
├── routes/         # API routes
├── utils/          # Utility functions (logger, jwt, password)
├── validators/     # Request validation schemas
├── app.ts          # Express app setup
└── server.ts       # Server entry point
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run init-db` - Initialize database schema

## Development

The project uses TypeScript for type safety and follows a modular architecture with:

- **Repository Pattern**: Abstraction over database operations
- **Error Handling**: Global error handler with operational vs programming errors
- **Logging**: Structured logging with Winston
- **Validation**: Schema validation with Zod
- **Security**: Best practices with Helmet, CORS, JWT, bcrypt
