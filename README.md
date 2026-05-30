# 🎨 HastKalaHub - Authentic Gujarati Handicrafts E-commerce Platform

A complete full-stack e-commerce platform showcasing traditional Gujarati handicrafts, connecting local artisans with customers worldwide.

## 🌟 Features

### 🛍️ **User Features**

- **Browse Products**: Explore authentic handicrafts by category
- **Advanced Search & Filtering**: Find products by category, price, and artisan
- **Shopping Cart**: Add/remove items with quantity management
- **Secure Checkout**: Complete order placement with shipping details
- **Order Tracking**: View order history and status
- **User Authentication**: Secure login/registration system
- **Wishlist**: Save favorite products for later
- **Product Reviews**: Rate and review purchased items

### 👨‍🎨 **Artisan Features**

- **Product Management**: Add, edit, delete, and manage product inventory
- **Order Management**: View and update order status
- **Earnings Dashboard**: Track sales and earnings
- **Profile Management**: Update artisan profile and information
- **Product Analytics**: View product performance metrics

### 👑 **Admin Features**

- **User Management**: Approve artisans, manage users
- **Order Oversight**: Monitor all orders and resolve issues
- **Category Management**: Add/edit product categories
- **Product Moderation**: Review and approve artisan products
- **Analytics Dashboard**: Platform-wide statistics and insights

## 🛠️ Tech Stack

### **Frontend**

- **React 18** - Modern React with hooks
- **Vite** - Fast build tool and dev server
- **Axios** - HTTP client for API calls
- **React Router** - Client-side routing
- **CSS3** - Custom styling with responsive design

### **Backend**

- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **JWT** - JSON Web Tokens for authentication
- **bcryptjs** - Password hashing

### **Security & Validation**

- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - bcrypt encryption
- **Input Validation** - express-validator
- **CORS** - Cross-origin resource sharing
- **Role-based Access Control** - Admin, Artisan, User roles

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd hastkalahub
   ```

2. **Backend Setup**

   ```bash
   cd hastkalahub-backend
   npm install
   # Copy .env file and configure
   cp .env.example .env
   # Edit .env with your MongoDB URI and JWT secret
   npm run seed  # Populate database with sample data
   npm start     # Start backend server on port 5000
   ```

3. **Frontend Setup**
   ```bash
   cd hastkalahub  # Root directory
   npm install
   npm run dev     # Start frontend dev server on port 5174
   ```

## 📊 Database Schema

### **Users Collection**

- Admin, Artisan, and Customer roles
- Authentication and profile information

### **Products Collection**

- Product details, pricing, inventory
- Category and artisan relationships
- Images, tags, and descriptions

### **Orders Collection**

- Order items, total amounts
- Shipping and billing addresses
- Order status tracking

### **Categories Collection**

- Product categorization
- Hierarchical structure support

## 🔐 Default Accounts

### **Admin Access**

- Email: `admin@hastkalahub.com`
- Password: `admin123`

### **Artisan Accounts**

- `rajesh@example.com` / `password123` - Textiles specialist
- `meera@example.com` / `password123` - Pottery specialist
- `kiran@example.com` / `password123` - Jewelry specialist
- `priya@example.com` / `password123` - Woodwork specialist
- `amit@example.com` / `password123` - Paintings specialist

### **Sample Users**

- `john@example.com` / `password123`
- `sarah@example.com` / `password123`

## 📁 Project Structure

```
hastkalahub/
├── hastkalahub-backend/          # Backend API
│   ├── models/                   # Database models
│   ├── routes/                   # API endpoints
│   ├── controllers/              # Business logic
│   ├── middleware/               # Auth & validation
│   └── seed.js                   # Database seeding
├── hastkalahub/                  # Frontend React App
│   ├── src/
│   │   ├── components/           # Reusable components
│   │   ├── pages/                # Page components
│   │   ├── admin/                # Admin dashboard
│   │   ├── ARTIST/               # Artisan dashboard
│   │   ├── userside/             # User-facing pages
│   │   ├── api.js                # API integration
│   │   └── utils/                # Helper functions
│   └── public/                   # Static assets
```

## 🌐 API Endpoints

### **Authentication**

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### **Products**

- `GET /api/user/products` - Get all products (users)
- `GET /api/artisan/products` - Get artisan's products
- `POST /api/artisan/products` - Add new product
- `PUT /api/artisan/products/:id` - Update product
- `DELETE /api/artisan/products/:id` - Delete product

### **Orders**

- `GET /api/user/orders` - Get user orders
- `GET /api/artisan/orders` - Get artisan orders
- `POST /api/user/checkout` - Place new order

### **Admin**

- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/:id/approve` - Approve artisan
- `GET /api/admin/orders` - Get all orders

## 🎨 Sample Data

The platform comes pre-loaded with:

- **18+ Handicraft Products** across 8 categories
- **5 Skilled Artisans** with different specializations
- **Sample Orders** demonstrating the purchase flow
- **Complete Product Catalog** with images and descriptions

## 🚀 Deployment

### **Environment Variables**

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/hastkalahub
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d
```

### **Production Build**

```bash
# Frontend
npm run build

# Backend
npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Built with ❤️ for preserving traditional Gujarati handicrafts
- Supporting local artisans and cultural heritage
- Promoting sustainable and authentic craftsmanship

---

**HastKalaHub** - Where Tradition Meets Technology 🎨✨
