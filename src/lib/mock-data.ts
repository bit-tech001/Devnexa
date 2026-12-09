export const repositories = [
  {
    id: "1",
    name: "ecommerce-api",
    owner: "bitu-dev",
    language: "TypeScript",
    languageColor: "#3178c6",
    files: 247,
    lastIndexed: "2 hours ago",
    status: "indexed" as const,
    stars: 128,
    description: "Full-stack e-commerce REST API with Node.js and Express",
  },
  {
    id: "2",
    name: "react-dashboard",
    owner: "bitu-dev",
    language: "TypeScript",
    languageColor: "#3178c6",
    files: 183,
    lastIndexed: "5 hours ago",
    status: "indexed" as const,
    stars: 89,
    description: "Admin dashboard built with React and Tailwind CSS",
  },
  {
    id: "3",
    name: "ml-pipeline",
    owner: "bitu-dev",
    language: "Python",
    languageColor: "#3572A5",
    files: 92,
    lastIndexed: "1 day ago",
    status: "processing" as const,
    stars: 45,
    description: "Machine learning data processing pipeline",
  },
  {
    id: "4",
    name: "mobile-app",
    owner: "bitu-dev",
    language: "Dart",
    languageColor: "#00B4AB",
    files: 156,
    lastIndexed: "3 days ago",
    status: "indexed" as const,
    stars: 67,
    description: "Cross-platform mobile application with Flutter",
  },
  {
    id: "5",
    name: "auth-service",
    owner: "bitu-dev",
    language: "Go",
    languageColor: "#00ADD8",
    files: 43,
    lastIndexed: "12 hours ago",
    status: "failed" as const,
    stars: 34,
    description: "Microservice for authentication and authorization",
  },
];

export const activityTimeline = [
  { id: "1", type: "indexed", message: "Repository ecommerce-api indexed", time: "2 hours ago", icon: "git-branch" },
  { id: "2", type: "analysis", message: "AI analysis completed for react-dashboard", time: "3 hours ago", icon: "brain" },
  { id: "3", type: "pr", message: "PR #142 reviewed on ecommerce-api", time: "5 hours ago", icon: "git-pull-request" },
  { id: "4", type: "tests", message: "42 tests passed for auth-service", time: "6 hours ago", icon: "check-circle" },
  { id: "5", type: "patch", message: "Patch generated for orderController.js", time: "8 hours ago", icon: "code" },
];

export const fileTree = [
  {
    name: "src",
    type: "folder" as const,
    expanded: true,
    children: [
      {
        name: "controllers",
        type: "folder" as const,
        expanded: true,
        children: [
          { name: "orderController.js", type: "file" as const, language: "javascript" },
          { name: "productController.js", type: "file" as const, language: "javascript" },
          { name: "userController.js", type: "file" as const, language: "javascript" },
          { name: "paymentController.js", type: "file" as const, language: "javascript" },
        ],
      },
      {
        name: "models",
        type: "folder" as const,
        expanded: false,
        children: [
          { name: "Order.js", type: "file" as const, language: "javascript" },
          { name: "Product.js", type: "file" as const, language: "javascript" },
          { name: "User.js", type: "file" as const, language: "javascript" },
        ],
      },
      {
        name: "routes",
        type: "folder" as const,
        expanded: false,
        children: [
          { name: "order.js", type: "file" as const, language: "javascript" },
          { name: "product.js", type: "file" as const, language: "javascript" },
          { name: "auth.js", type: "file" as const, language: "javascript" },
        ],
      },
      {
        name: "middleware",
        type: "folder" as const,
        expanded: false,
        children: [
          { name: "auth.js", type: "file" as const, language: "javascript" },
          { name: "validation.js", type: "file" as const, language: "javascript" },
        ],
      },
      {
        name: "services",
        type: "folder" as const,
        expanded: false,
        children: [
          { name: "OrderService.js", type: "file" as const, language: "javascript" },
          { name: "PaymentService.js", type: "file" as const, language: "javascript" },
          { name: "EmailService.js", type: "file" as const, language: "javascript" },
        ],
      },
      { name: "app.js", type: "file" as const, language: "javascript" },
      { name: "server.js", type: "file" as const, language: "javascript" },
    ],
  },
  {
    name: "tests",
    type: "folder" as const,
    expanded: false,
    children: [
      { name: "order.test.js", type: "file" as const, language: "javascript" },
      { name: "product.test.js", type: "file" as const, language: "javascript" },
      { name: "auth.test.js", type: "file" as const, language: "javascript" },
    ],
  },
  { name: "package.json", type: "file" as const, language: "json" },
  { name: "README.md", type: "file" as const, language: "markdown" },
  { name: ".env", type: "file" as const, language: "env" },
];

export const repoFileTrees: Record<string, typeof fileTree> = {
  "1": fileTree,
  "2": [
    {
      name: "src",
      type: "folder" as const,
      expanded: true,
      children: [
        {
          name: "components",
          type: "folder" as const,
          expanded: true,
          children: [
            { name: "Dashboard.tsx", type: "file" as const, language: "typescript" },
            { name: "Sidebar.tsx", type: "file" as const, language: "typescript" },
            { name: "Chart.tsx", type: "file" as const, language: "typescript" },
            { name: "Table.tsx", type: "file" as const, language: "typescript" },
            { name: "Modal.tsx", type: "file" as const, language: "typescript" },
          ],
        },
        {
          name: "hooks",
          type: "folder" as const,
          expanded: false,
          children: [
            { name: "useAuth.ts", type: "file" as const, language: "typescript" },
            { name: "useApi.ts", type: "file" as const, language: "typescript" },
          ],
        },
        {
          name: "pages",
          type: "folder" as const,
          expanded: false,
          children: [
            { name: "Home.tsx", type: "file" as const, language: "typescript" },
            { name: "Settings.tsx", type: "file" as const, language: "typescript" },
            { name: "Profile.tsx", type: "file" as const, language: "typescript" },
          ],
        },
        { name: "App.tsx", type: "file" as const, language: "typescript" },
        { name: "index.tsx", type: "file" as const, language: "typescript" },
      ],
    },
    { name: "package.json", type: "file" as const, language: "json" },
    { name: "tsconfig.json", type: "file" as const, language: "json" },
    { name: "tailwind.config.js", type: "file" as const, language: "javascript" },
  ],
  "3": [
    {
      name: "src",
      type: "folder" as const,
      expanded: true,
      children: [
        {
          name: "pipelines",
          type: "folder" as const,
          expanded: true,
          children: [
            { name: "data_pipeline.py", type: "file" as const, language: "python" },
            { name: "feature_engineering.py", type: "file" as const, language: "python" },
            { name: "model_training.py", type: "file" as const, language: "python" },
          ],
        },
        {
          name: "models",
          type: "folder" as const,
          expanded: false,
          children: [
            { name: "classifier.py", type: "file" as const, language: "python" },
            { name: "regressor.py", type: "file" as const, language: "python" },
          ],
        },
        { name: "main.py", type: "file" as const, language: "python" },
        { name: "config.yaml", type: "file" as const, language: "yaml" },
      ],
    },
    { name: "requirements.txt", type: "file" as const, language: "text" },
    { name: "setup.py", type: "file" as const, language: "python" },
  ],
  "4": [
    {
      name: "lib",
      type: "folder" as const,
      expanded: true,
      children: [
        {
          name: "screens",
          type: "folder" as const,
          expanded: true,
          children: [
            { name: "home_screen.dart", type: "file" as const, language: "dart" },
            { name: "profile_screen.dart", type: "file" as const, language: "dart" },
            { name: "settings_screen.dart", type: "file" as const, language: "dart" },
          ],
        },
        {
          name: "widgets",
          type: "folder" as const,
          expanded: false,
          children: [
            { name: "custom_button.dart", type: "file" as const, language: "dart" },
            { name: "card_widget.dart", type: "file" as const, language: "dart" },
          ],
        },
        { name: "main.dart", type: "file" as const, language: "dart" },
      ],
    },
    { name: "pubspec.yaml", type: "file" as const, language: "yaml" },
  ],
  "5": [
    {
      name: "cmd",
      type: "folder" as const,
      expanded: true,
      children: [
        { name: "main.go", type: "file" as const, language: "go" },
      ],
    },
    {
      name: "internal",
      type: "folder" as const,
      expanded: true,
      children: [
        {
          name: "handlers",
          type: "folder" as const,
          expanded: false,
          children: [
            { name: "auth.go", type: "file" as const, language: "go" },
            { name: "user.go", type: "file" as const, language: "go" },
          ],
        },
        {
          name: "middleware",
          type: "folder" as const,
          expanded: false,
          children: [
            { name: "jwt.go", type: "file" as const, language: "go" },
            { name: "cors.go", type: "file" as const, language: "go" },
          ],
        },
      ],
    },
    { name: "go.mod", type: "file" as const, language: "go" },
    { name: "Dockerfile", type: "file" as const, language: "dockerfile" },
  ],
};

export function getFileTree(repoId: string): typeof fileTree {
  return repoFileTrees[repoId] || fileTree;
}

export const sampleCode = `const OrderController = {
  async createOrder(req, res) {
    try {
      const { productId, quantity, userId } = req.body;

      // Validate product exists
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Check stock availability
      if (product.stock < quantity) {
        return res.status(400).json({ error: 'Insufficient stock' });
      }

      // Calculate total
      const total = product.price * quantity;

      // Create order
      const order = await Order.create({
        userId,
        productId,
        quantity,
        total,
        status: 'pending'
      });

      // Process payment
      const payment = await PaymentService.process({
        orderId: order._id,
        amount: total,
        userId
      });

      // Update stock
      product.stock -= quantity;
      await product.save();

      // Send confirmation email
      await EmailService.sendOrderConfirmation(order, user);

      res.status(201).json({ order, payment });
    } catch (error) {
      // BUG: This is causing 500 errors
      res.status(500).json({ error: error.message });
    }
  }
};`;

export const diffCode = {
  removed: [
    { line: 42, content: "    const total = product.price * quantity;" },
    { line: 43, content: "" },
    { line: 44, content: "    // Create order" },
    { line: 45, content: "    const order = await Order.create({" },
    { line: 46, content: "      userId," },
    { line: 47, content: "      productId," },
    { line: 48, content: "      quantity," },
    { line: 49, content: "      total," },
    { line: 50, content: '      status: "pending"' },
    { line: 51, content: "    });" },
  ],
  added: [
    { line: 42, content: "    const total = product.price * quantity;" },
    { line: 43, content: "" },
    { line: 44, content: "    // Validate stock in transaction" },
    { line: 45, content: "    const session = await mongoose.startSession();" },
    { line: 46, content: "    session.startTransaction();" },
    { line: 47, content: "" },
    { line: 48, content: "    try {" },
    { line: 49, content: "      // Create order in transaction" },
    { line: 50, content: "      const order = await Order.create([{" },
    { line: 51, content: "        userId," },
    { line: 52, content: "        productId," },
    { line: 53, content: "        quantity," },
    { line: 54, content: "        total," },
    { line: 55, content: '        status: "pending"' },
    { line: 56, content: "      }], { session });" },
    { line: 57, content: "" },
    { line: 58, content: "      // Process payment" },
    { line: 59, content: "      const payment = await PaymentService.process({" },
    { line: 60, content: "        orderId: order[0]._id," },
    { line: 61, content: "        amount: total," },
    { line: 62, content: "        userId," },
    { line: 63, content: "        session" },
    { line: 64, content: "      });" },
    { line: 65, content: "" },
    { line: 66, content: "      // Update stock atomically" },
    { line: 67, content: "      await Product.findByIdAndUpdate(" },
    { line: 68, content: "        productId," },
    { line: 69, content: "        { $inc: { stock: -quantity } }," },
    { line: 70, content: "        { session }" },
    { line: 71, content: "      );" },
    { line: 72, content: "" },
    { line: 73, content: "      await session.commitTransaction();" },
    { line: 74, content: "      res.status(201).json({ order: order[0], payment });" },
    { line: 75, content: "    } catch (txnError) {" },
    { line: 76, content: "      await session.abortTransaction();" },
    { line: 77, content: "      throw txnError;" },
    { line: 78, content: "    } finally {" },
    { line: 79, content: "      session.endSession();" },
    { line: 80, content: "    }" },
  ],
};

export const securityFindings = [
  { id: "1", file: "authController.js", issue: "Hardcoded API secret in source code", severity: "critical", status: "open", line: 23 },
  { id: "2", file: "middleware/auth.js", issue: "JWT token not validated for expiration", severity: "high", status: "open", line: 45 },
  { id: "3", file: "routes/order.js", issue: "SQL injection vulnerability in query builder", severity: "critical", status: "open", line: 67 },
  { id: "4", file: "services/PaymentService.js", issue: "Sensitive payment data logged in plaintext", severity: "high", status: "open", line: 84 },
  { id: "5", file: "utils/helpers.js", issue: "Weak random number generation for tokens", severity: "medium", status: "open", line: 12 },
  { id: "6", file: "middleware/validation.js", issue: "Missing input sanitization on user endpoints", severity: "medium", status: "open", line: 34 },
  { id: "7", file: "config/database.js", issue: "Database credentials in environment variable", severity: "low", status: "resolved", line: 8 },
  { id: "8", file: "routes/product.js", issue: "Rate limiting not applied to search endpoint", severity: "low", status: "open", line: 56 },
];

export const testResults = [
  { name: "should create order with valid data", status: "passed", duration: "23ms" },
  { name: "should reject order with invalid product", status: "passed", duration: "12ms" },
  { name: "should reject unauthorized requests", status: "passed", duration: "8ms" },
  { name: "should handle insufficient stock", status: "passed", duration: "15ms" },
  { name: "should handle database connection errors", status: "passed", duration: "45ms" },
  { name: "should validate email format", status: "passed", duration: "5ms" },
  { name: "should process payment successfully", status: "passed", duration: "89ms" },
  { name: "should rollback on payment failure", status: "passed", duration: "67ms" },
];

export const prFindings = {
  potentialBugs: 2,
  securityIssues: 1,
  performanceIssues: 1,
  suggestions: 3,
  details: [
    {
      type: "bug",
      file: "PaymentService.js",
      line: 84,
      message: "Database transaction may remain open when the payment provider fails.",
      severity: "high",
    },
    {
      type: "bug",
      file: "OrderController.js",
      line: 47,
      message: "Race condition: stock check and update are not atomic.",
      severity: "high",
    },
    {
      type: "security",
      file: "authController.js",
      line: 23,
      message: "API secret is hardcoded instead of using environment variables.",
      severity: "critical",
    },
    {
      type: "performance",
      file: "OrderService.js",
      line: 56,
      message: "N+1 query detected when fetching order items with product details.",
      severity: "medium",
    },
  ],
};

export const architectureNodes = [
  { id: "frontend", label: "Frontend", type: "frontend", x: 400, y: 50 },
  { id: "gateway", label: "API Gateway", type: "gateway", x: 400, y: 150 },
  { id: "auth", label: "Auth Service", type: "service", x: 150, y: 280 },
  { id: "orders", label: "Order Service", type: "service", x: 350, y: 280 },
  { id: "payment", label: "Payment Service", type: "service", x: 550, y: 280 },
  { id: "users", label: "User Service", type: "service", x: 700, y: 280 },
  { id: "db", label: "PostgreSQL", type: "database", x: 400, y: 400 },
  { id: "redis", label: "Redis Cache", type: "cache", x: 200, y: 400 },
  { id: "email", label: "Email Service", type: "external", x: 650, y: 400 },
];

export const architectureEdges = [
  { from: "frontend", to: "gateway" },
  { from: "gateway", to: "auth" },
  { from: "gateway", to: "orders" },
  { from: "gateway", to: "payment" },
  { from: "gateway", to: "users" },
  { from: "auth", to: "db" },
  { from: "orders", to: "db" },
  { from: "payment", to: "db" },
  { from: "users", to: "db" },
  { from: "auth", to: "redis" },
  { from: "orders", to: "redis" },
  { from: "orders", to: "email" },
  { from: "payment", to: "email" },
];

export const orderServiceCode = `const OrderService = {
  async findById(orderId) {
    return Order.findById(orderId).populate('productId userId');
  },

  async getOrders({ userId, page = 1, limit = 20 }) {
    const skip = (page - 1) * limit;
    return Order.find({ userId }).skip(skip).limit(limit).sort({ createdAt: -1 });
  },

  async updateStatus(orderId, status) {
    const valid = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (!valid.includes(status)) {
      throw new Error('Invalid order status: ' + status);
    }
    return Order.findByIdAndUpdate(orderId, { status }, { new: true });
  }
};

module.exports = OrderService;`;

const productControllerCode = `const ProductController = {
  async getAll(req, res) {
    try {
      const { page = 1, limit = 20, search } = req.query;
      const query = search ? { name: { $regex: search, $options: 'i' } } : {};
      const products = await Product.find(query)
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ createdAt: -1 });
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getById(req, res) {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

module.exports = ProductController;`;

const userControllerCode = `const UserController = {
  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id).select('-passwordHash');
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async updateProfile(req, res) {
    try {
      const { name, email } = req.body;
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { name, email, updatedAt: new Date() },
        { new: true }
      ).select('-passwordHash');
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

module.exports = UserController;`;

const paymentControllerCode = `const PaymentController = {
  async processPayment(req, res) {
    try {
      const { orderId, amount, paymentMethod } = req.body;
      const payment = await PaymentService.process({
        orderId, amount, paymentMethod, userId: req.user.id
      });
      res.json({ success: true, payment });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getPaymentStatus(req, res) {
    try {
      const payment = await Payment.findOne({ orderId: req.params.orderId });
      if (!payment) {
        return res.status(404).json({ error: 'Payment not found' });
      }
      res.json({ status: payment.status });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

module.exports = PaymentController;`;

const orderModelCode = `const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1 },
  total: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);`;

const productModelCode = `const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0 },
  category: { type: String },
  imageUrl: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema);`;

const userModelCode = `const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);`;

const orderRouteCode = `const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');

router.post('/', authenticate, OrderController.createOrder);
router.get('/', authenticate, OrderController.getOrders);
router.get('/:id', authenticate, OrderController.getOrderById);
router.patch('/:id/status', authenticate, OrderController.updateStatus);

module.exports = router;`;

const productRouteCode = `const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/productController');

router.get('/', ProductController.getAll);
router.get('/:id', ProductController.getById);

module.exports = router;`;

const authRouteCode = `const express = require('express');
const router = express.Router();
const { login, signup, getProfile } = require('../middleware/auth');

router.post('/login', login);
router.post('/signup', signup);
router.get('/profile', getProfile);

module.exports = router;`;

const authMiddlewareCode = `const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

module.exports = { authenticate };`;

const validationCode = `const { body, validationResult } = require('express-validator');

const validateOrder = [
  body('productId').isMongoId().withMessage('Invalid product ID'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

module.exports = { validateOrder };`;

const paymentServiceCode = `const PaymentService = {
  async process({ orderId, amount, userId, paymentMethod }) {
    const payment = {
      id: Date.now().toString(),
      orderId, amount, userId,
      status: 'completed',
      processedAt: new Date()
    };
    return payment;
  },

  async refund(orderId) {
    return { orderId, status: 'refunded', refundedAt: new Date() };
  }
};

module.exports = PaymentService;`;

const emailServiceCode = `const EmailService = {
  async sendOrderConfirmation(order, user) {
    console.log('Sending order confirmation to', user.email);
    return { sent: true, to: user.email };
  },

  async sendShippingNotification(order, user) {
    console.log('Sending shipping notification to', user.email);
    return { sent: true, to: user.email };
  }
};

module.exports = EmailService;`;

const appCode = `const express = require('express');
const cors = require('cors');
const orderRoutes = require('./routes/order');
const productRoutes = require('./routes/product');
const authRoutes = require('./routes/auth');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

module.exports = app;`;

const serverCode = `const app = require('./app');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log('Server running on port', PORT);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });`;

const packageJsonCode = `{
  "name": "ecommerce-api",
  "version": "1.0.0",
  "description": "Full-stack e-commerce REST API",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^7.0.0",
    "jsonwebtoken": "^9.0.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5"
  }
}`;

const readmeCode = `# E-Commerce API

A full-stack e-commerce REST API built with Node.js and Express.

## Features
- User authentication with JWT
- Product management
- Order processing with payment integration
- Email notifications

## Getting Started
npm install
npm run dev

## API Endpoints
- POST /api/auth/login - User login
- POST /api/auth/signup - User registration
- GET /api/products - Get all products
- POST /api/orders - Create order`;

const envCode = `PORT=3000
MONGO_URI=mongodb://localhost:27017/ecommerce
JWT_SECRET=your-secret-key-here
EMAIL_SERVICE_API_KEY=your-email-api-key
PAYMENT_GATEWAY_KEY=your-payment-key`;

const orderTestCode = `const request = require('supertest');
const app = require('../app');

describe('Order API', () => {
  it('should create a new order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: '507f1f77bcf86cd799439011', quantity: 2 });
    expect(res.status).toBe(201);
    expect(res.body.order).toHaveProperty('id');
  });

  it('should return 404 for invalid product', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: 'invalid', quantity: 1 });
    expect(res.status).toBe(400);
  });
});`;

const productTestCode = `const request = require('supertest');
const app = require('../app');

describe('Product API', () => {
  it('should get all products', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});`;

const authTestCode = `const request = require('supertest');
const app = require('../app');

describe('Auth API', () => {
  it('should login with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  it('should reject invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});`;

const dashboardTsxCode = `import React from 'react';
import { useApi } from '../hooks/useApi';
import { Chart } from '../components/Chart';

export function Dashboard() {
  const { data, loading } = useApi('/api/stats');
  if (loading) return <div>Loading...</div>;
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card p-4 rounded-lg shadow">
          <h3 className="text-gray-500">Total Users</h3>
          <p className="text-3xl font-bold">{data?.totalUsers}</p>
        </div>
        <div className="bg-card p-4 rounded-lg shadow">
          <h3 className="text-gray-500">Revenue</h3>
          <p className="text-3xl font-bold">{data?.revenue}</p>
        </div>
        <div className="bg-card p-4 rounded-lg shadow">
          <h3 className="text-gray-500">Orders</h3>
          <p className="text-3xl font-bold">{data?.totalOrders}</p>
        </div>
      </div>
      <div className="mt-6">
        <Chart data={data?.chartData || []} />
      </div>
    </div>
  );
}`;

const sidebarTsxCode = `import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { path: '/', label: 'Dashboard' },
  { path: '/users', label: 'Users' },
  { path: '/orders', label: 'Orders' },
  { path: '/products', label: 'Products' },
  { path: '/settings', label: 'Settings' },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-gray-900 text-white min-h-screen">
      <div className="p-4">
        <h2 className="text-xl font-bold">Admin Panel</h2>
      </div>
      <nav>
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              \`block px-4 py-2 hover:bg-gray-800 \${isActive ? 'bg-gray-800' : ''}\`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}`;

const chartTsxCode = `import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ChartProps {
  data: { name: string; value: number }[];
}

export function Chart({ data }: ChartProps) {
  return (
    <div className="bg-card p-4 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4">Analytics</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="value" stroke="#8884d8" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}`;

const tableTsxCode = `import React from 'react';

interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
}

export function Table<T extends Record<string, any>>({ columns, data }: TableProps<T>) {
  return (
    <table className="w-full">
      <thead>
        <tr className="border-b">
          {columns.map(col => (
            <th key={col.key} className="text-left p-3 font-medium text-gray-600">
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((item, i) => (
          <tr key={i} className="border-b hover:bg-gray-50">
            {columns.map(col => (
              <td key={col.key} className="p-3">
                {col.render ? col.render(item) : item[col.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}`;

const reactAppCode = `import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Settings } from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex">
        <Sidebar />
        <main className="flex-1 bg-gray-100 min-h-screen">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}`;

const reactIndexCode = `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);`;

const reactPackageJsonCode = `{
  "name": "react-dashboard",
  "version": "1.0.0",
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "recharts": "^2.10.0"
  }
}`;

const dataPipelineCode = `import pandas as pd
from typing import Dict

class DataPipeline:
    def __init__(self, config: Dict):
        self.config = config
        self.source = config.get('source')

    def extract(self, query: str) -> pd.DataFrame:
        print(f"Extracting data from {self.source}")
        return pd.read_sql(query, self.source)

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.dropna()
        df = df.drop_duplicates()
        return df

    def load(self, df: pd.DataFrame, target: str) -> None:
        print(f"Loading {len(df)} rows into {target}")
        df.to_sql(target, self.source, if_exists='replace', index=False)

    def run(self, query: str, target: str) -> None:
        df = self.extract(query)
        df = self.transform(df)
        self.load(df, target)
        print("Pipeline completed successfully")`;

const mainPyCode = `from src.pipelines.data_pipeline import DataPipeline
from src.pipelines.model_training import ModelTrainer

def main():
    config = {
        'source': 'postgresql://localhost/ml_db',
        'model': 'random_forest'
    }
    pipeline = DataPipeline(config)
    pipeline.run("SELECT * FROM raw_data", "processed_data")
    trainer = ModelTrainer(config)
    trainer.train('processed_data', 'target_column')

if __name__ == '__main__':
    main()`;

const modelTrainingCode = `from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import pandas as pd

class ModelTrainer:
    def __init__(self, config):
        self.config = config
        self.model = RandomForestClassifier(n_estimators=100)

    def train(self, data_table: str, target_column: str):
        df = pd.read_sql(f"SELECT * FROM {data_table}", self.config['source'])
        X = df.drop(columns=[target_column])
        y = df[target_column]
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)
        self.model.fit(X_train, y_train)
        predictions = self.model.predict(X_test)
        accuracy = accuracy_score(y_test, predictions)
        print(f"Model accuracy: {accuracy:.2%}")`;

const featureEngineeringCode = `import pandas as pd
import numpy as np

class FeatureEngineer:
    def __init__(self):
        self.features = []

    def add_feature(self, name, func):
        self.features.append((name, func))

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        for name, func in self.features:
            df[name] = func(df)
        return df

    @staticmethod
    def log_transform(series):
        return np.log1p(series)

    @staticmethod
    def normalize(series):
        return (series - series.mean()) / series.std()`;

const classifierCode = `from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import classification_report

class Classifier:
    def __init__(self):
        self.model = DecisionTreeClassifier()

    def fit(self, X, y):
        self.model.fit(X, y)

    def predict(self, X):
        return self.model.predict(X)

    def evaluate(self, X, y):
        predictions = self.predict(X)
        return classification_report(y, predictions)`;

const regressorCode = `from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score
import numpy as np

class Regressor:
    def __init__(self):
        self.model = LinearRegression()

    def fit(self, X, y):
        self.model.fit(X, y)

    def predict(self, X):
        return self.model.predict(X)

    def evaluate(self, X, y):
        predictions = self.predict(X)
        mse = mean_squared_error(y, predictions)
        r2 = r2_score(y, predictions)
        return {'mse': mse, 'r2': r2, 'rmse': np.sqrt(mse)}`;

const flutterMainCode = `import 'package:flutter/material.dart';
import 'screens/home_screen.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Mobile App',
      theme: ThemeData(
        primarySwatch: Colors.blue,
        useMaterial3: true,
      ),
      home: const HomeScreen(),
    );
  }
}`;

const homeScreenCode = `import 'package:flutter/material.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Home')),
      body: const Center(
        child: Text('Welcome to the Mobile App'),
      ),
    );
  }
}`;

const profileScreenCode = `import 'package:flutter/material.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: const Center(
        child: Text('User Profile'),
      ),
    );
  }
}`;

const settingsScreenCode = `import 'package:flutter/material.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        children: [
          SwitchListTile(
            title: const Text('Dark Mode'),
            value: false,
            onChanged: (value) {},
          ),
          ListTile(
            title: const Text('About'),
            trailing: const Icon(Icons.chevron_right),
          ),
        ],
      ),
    );
  }
}`;

const goMainCode = `package main

import (
\t"fmt"
\t"log"
\t"net/http"
\t"github.com/gorilla/mux"
)

func main() {
\tr := mux.NewRouter()
\tr.HandleFunc("/health", healthHandler).Methods("GET")
\tr.HandleFunc("/api/auth", authHandler).Methods("POST")
\tr.HandleFunc("/api/users", userHandler).Methods("GET")
\tfmt.Println("Server starting on :8080")
\tlog.Fatal(http.ListenAndServe(":8080", r))
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
\tw.Header().Set("Content-Type", "application/json")
\tw.Write([]byte("{\\"status\\": \\"ok\\"}"))
}

func authHandler(w http.ResponseWriter, r *http.Request) {
\tw.Header().Set("Content-Type", "application/json")
\tw.Write([]byte("{\\"token\\": \\"sample-jwt-token\\"}"))
}

func userHandler(w http.ResponseWriter, r *http.Request) {
\tw.Header().Set("Content-Type", "application/json")
\tw.Write([]byte("{\\"users\\": []}"))
}`;

const goAuthHandlerCode = `package handlers

import (
\t"encoding/json"
\t"net/http"
\t"auth-service/internal/middleware"
)

type AuthRequest struct {
\tEmail    string \`json:"email"\`
\tPassword string \`json:"password"\`
}

func HandleLogin(w http.ResponseWriter, r *http.Request) {
\tvar req AuthRequest
\tif err := json.NewDecoder(r.Body).Decode(&req); err != nil {
\t\thttp.Error(w, "Invalid request body", http.StatusBadRequest)
\t\treturn
\t}

\ttoken, err := middleware.GenerateToken(req.Email)
\tif err != nil {
\t\thttp.Error(w, "Failed to generate token", http.StatusInternalServerError)
\t\treturn
\t}

\tjson.NewEncoder(w).Encode(map[string]string{"token": token})
}`;

const goUserHandlerCode = `package handlers

import (
\t"encoding/json"
\t"net/http"
)

type User struct {
\tID    string \`json:"id"\`
\tEmail string \`json:"email"\`
\tName  string \`json:"name"\`
}

func HandleGetUser(w http.ResponseWriter, r *http.Request) {
\tuser := User{
\t\tID:    "1",
\t\tEmail: "user@example.com",
\t\tName:  "Test User",
\t}
\tw.Header().Set("Content-Type", "application/json")
\tjson.NewEncoder(w).Encode(user)
}`;

const goJwtCode = `package middleware

import (
\t"time"
\t"github.com/golang-jwt/jwt/v5"
)

var jwtSecret = []byte("your-secret-key")

func GenerateToken(email string) (string, error) {
\tclaims := jwt.MapClaims{
\t\t"email": email,
\t\t"exp":   time.Now().Add(24 * time.Hour).Unix(),
\t}
\ttoken := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
\treturn token.SignedString(jwtSecret)
}

func ValidateToken(tokenString string) (*jwt.Token, error) {
\treturn jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
\t\treturn jwtSecret, nil
\t})
}`;

const goCorsCode = `package middleware

import "net/http"

func CORS(next http.Handler) http.Handler {
\treturn http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
\t\tw.Header().Set("Access-Control-Allow-Origin", "*")
\t\tw.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
\t\tw.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

\t\tif r.Method == "OPTIONS" {
\t\t\tw.WriteHeader(http.StatusOK)
\t\t\treturn
\t\t}

\t\tnext.ServeHTTP(w, r)
\t})
}`;

const goModCode = `module auth-service

go 1.21

require (
\tgithub.com/gorilla/mux v1.8.1
\tgithub.com/golang-jwt/jwt/v5 v5.2.0
)`;

const dockerfileCode = `FROM golang:1.21-alpine AS builder

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o main ./cmd/main.go

FROM alpine:latest
RUN apk --no-cache add ca-certificates
WORKDIR /root/
COPY --from=builder /app/main .
EXPOSE 8080
CMD ["./main"]`;

export const repoFileContents: Record<string, string> = {
  "1:orderController.js": sampleCode,
  "1:OrderService.js": orderServiceCode,
  "1:productController.js": productControllerCode,
  "1:userController.js": userControllerCode,
  "1:paymentController.js": paymentControllerCode,
  "1:Order.js": orderModelCode,
  "1:Product.js": productModelCode,
  "1:User.js": userModelCode,
  "1:order.js": orderRouteCode,
  "1:product.js": productRouteCode,
  "1:auth.js": authRouteCode,
  "1:auth.js (middleware)": authMiddlewareCode,
  "1:validation.js": validationCode,
  "1:OrderService.js (services)": orderServiceCode,
  "1:PaymentService.js": paymentServiceCode,
  "1:EmailService.js": emailServiceCode,
  "1:app.js": appCode,
  "1:server.js": serverCode,
  "1:order.test.js": orderTestCode,
  "1:product.test.js": productTestCode,
  "1:auth.test.js": authTestCode,
  "1:package.json": packageJsonCode,
  "1:README.md": readmeCode,
  "1:.env": envCode,
  "2:Dashboard.tsx": dashboardTsxCode,
  "2:Sidebar.tsx": sidebarTsxCode,
  "2:Chart.tsx": chartTsxCode,
  "2:Table.tsx": tableTsxCode,
  "2:App.tsx": reactAppCode,
  "2:index.tsx": reactIndexCode,
  "2:package.json": reactPackageJsonCode,
  "3:data_pipeline.py": dataPipelineCode,
  "3:main.py": mainPyCode,
  "3:model_training.py": modelTrainingCode,
  "3:feature_engineering.py": featureEngineeringCode,
  "3:classifier.py": classifierCode,
  "3:regressor.py": regressorCode,
  "4:main.dart": flutterMainCode,
  "4:home_screen.dart": homeScreenCode,
  "4:profile_screen.dart": profileScreenCode,
  "4:settings_screen.dart": settingsScreenCode,
  "5:main.go": goMainCode,
  "5:auth.go": goAuthHandlerCode,
  "5:user.go": goUserHandlerCode,
  "5:jwt.go": goJwtCode,
  "5:cors.go": goCorsCode,
  "5:go.mod": goModCode,
  "5:Dockerfile": dockerfileCode,
};

export function getFileContent(repoId: string, fileName: string): string {
  const key = `${repoId}:${fileName}`;
  return repoFileContents[key] || sampleCode;
}
