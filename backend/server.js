const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

const migrateLegacyProductImages = () => {
  const targetDir = path.join(__dirname, '../public/images');
  const legacyDir = path.join(__dirname, 'uploads/products');

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  if (!fs.existsSync(legacyDir)) {
    return;
  }

  const files = fs.readdirSync(legacyDir);
  files.forEach((fileName) => {
    const sourceFile = path.join(legacyDir, fileName);
    const targetFile = path.join(targetDir, fileName);
    if (!fs.existsSync(targetFile)) {
      fs.copyFileSync(sourceFile, targetFile);
    }
  });
};

migrateLegacyProductImages();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      const allowedOrigin = process.env.CLIENT_URL;
      if (!origin || (allowedOrigin && origin === allowedOrigin) || /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true
  }
});

// Store io in app for access in controllers
app.set('io', io);

const isProduction = process.env.NODE_ENV === 'production';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_MAX) || (isProduction ? 200 : 2000),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || (isProduction ? 25 : 300),
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  message: { success: false, message: 'Too many auth attempts. Please wait and retry.' },
});

// Middleware
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    const allowedOrigin = process.env.CLIENT_URL;

    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigin && origin === allowedOrigin) {
      callback(null, true);
      return;
    }

    if (/^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/images', express.static(path.join(__dirname, '../public/images')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/admin', authLimiter);

// Routes
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/artist', require('./routes/artistRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api', require('./routes/orderRoutes'));

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});

// Socket.io Connection Logic
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Join a room based on user role/ID
  socket.on('join', (data) => {
    const { userId, role } = data;
    if (userId) {
      socket.join(userId);
      console.log(`Socket ${socket.id} joined room: ${userId}`);
    }
    if (role === 'admin') {
      socket.join('admin_room');
      console.log(`Socket ${socket.id} joined admin_room`);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Uploaded image is too large. Please use a smaller image.' });
  }
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const DEFAULT_PORT = Number(process.env.PORT) || 5000;

const startServer = (port) => {
  httpServer.listen(port, () => {
    console.log(`Server running on port ${port}`);
  }).on('error', (error) => {
    console.error('Server startup error:', error.message);
    process.exit(1);
  });
};

startServer(DEFAULT_PORT);