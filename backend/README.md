# HastKalaHub Backend

This is the backend for the HastKalaHub admin system, built with Node.js, Express, and MongoDB.

## Features

- Secure admin authentication with JWT
- Password hashing with bcryptjs
- Session expiration (15 minutes)
- Protected admin routes
- Full CRUD operations for users
- User search and status toggle
- MongoDB integration with Mongoose

## Setup

1. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Set up environment variables in `.env`:

   ```
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/hastkalahub
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRE=15m
   CLIENT_URL=http://localhost:5173

   # Required for OTP emails
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-gmail-app-password
   SMTP_FROM=HastKalaHub <your-email@gmail.com>
   ```

   You can copy from `.env.example` and then replace values.

3. Seed the database with default admin:

   ```bash
   npm run seed
   ```

4. Seed sample users:

   ```bash
   npm run seed-users
   ```

5. Start the server:

   ```bash
   npm start
   ```

   Or for development:

   ```bash
   npm run dev
   ```

## API Endpoints

### Admin Authentication

- `POST /api/admin/login` - Login admin
  - Body: `{ email, password }`
  - Response: `{ token, user: { id, name, email, role } }`

- `GET /api/admin/dashboard` - Get admin dashboard (protected)

### User Management (Admin only)

- `GET /api/users` - Get all users (with optional search: `?search=term`)
- `GET /api/users/:id` - Get single user
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `PATCH /api/users/:id/status` - Toggle user status

## Default Admin Credentials

- Email: admin@hastkalahub.com
- Password: admin123

## Response Format

Success:

```json
{ "success": true, "data": ... }
```

Error:

```json
{ "success": false, "message": "Error message" }
```

## Security

- Passwords are hashed with bcryptjs
- JWT tokens expire in 15 minutes
- Only predefined admins can login
- All user routes require admin authentication

### Admin Authentication

- `POST /api/admin/login` - Login admin
  - Body: `{ email, password }`
  - Response: `{ token, user: { id, name, email, role } }`

- `GET /api/admin/dashboard` - Get admin dashboard (protected)
  - Headers: `Authorization: Bearer <token>`

## Default Admin Credentials

- Email: admin@hastkalahub.com
- Password: admin123

## Security

- Passwords are hashed with bcryptjs
- JWT tokens expire in 15 minutes
- Only predefined admins can login
- No public registration
