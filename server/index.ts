import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

const app = express();
const PORT = parseInt(process.env.PORT || '8000', 10);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database configuration (using MySQL from the PHP config)
const dbConfig = {
  host: '82.25.105.94',
  port: 3306,
  user: 'cybaemtech.net',
  password: 'Cybaem@2025',
  database: 'cybaemtech.net',
  charset: 'utf8mb4',
  ssl: undefined,
  connectTimeout: 10000,
  acquireTimeout: 10000,
};

let db: mysql.Pool;

// Initialize database connection
async function initDatabase() {
  try {
    db = mysql.createPool({
      ...dbConfig,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test the connection
    const connection = await db.getConnection();
    console.log('✅ Connected to MySQL database');
    connection.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

// Health check endpoint
app.get('/api', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

// Auth endpoints
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username and password are required' 
      });
    }

    // Query user from database
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE username = ? AND password = ?',
      [username, password]
    );

    const users = rows as any[];
    
    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const user = users[0];
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// Get user profile
app.get('/api/auth/me', async (req, res) => {
  try {
    // For now, return a test user - in production, this would validate JWT token
    res.json({
      success: true,
      data: {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        role: 'admin'
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// Licenses endpoints
app.get('/api/licenses', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM licenses ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Get licenses error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// Clients endpoints
app.get('/api/clients', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM clients ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// Dashboard stats endpoint
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    // Get basic stats
    const [totalLicensesResult] = await db.execute(
      'SELECT COUNT(*) as count FROM licenses'
    );
    
    const [totalClientsResult] = await db.execute(
      'SELECT COUNT(*) as count FROM clients'
    );
    
    const [activeLicensesResult] = await db.execute(
      'SELECT COUNT(*) as count FROM licenses WHERE status = "active"'
    );
    
    const [expiredLicensesResult] = await db.execute(
      'SELECT COUNT(*) as count FROM licenses WHERE status = "expired"'
    );

    const totalLicenses = (totalLicensesResult as any[])[0];
    const totalClients = (totalClientsResult as any[])[0];
    const activeLicenses = (activeLicensesResult as any[])[0];
    const expiredLicenses = (expiredLicensesResult as any[])[0];

    res.json({
      success: true,
      data: {
        totalLicenses: totalLicenses.count,
        totalClients: totalClients.count,
        activeLicenses: activeLicenses.count,
        expiredLicenses: expiredLicenses.count
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// Start server
async function startServer() {
  try {
    await initDatabase();
    
    app.listen(PORT, 'localhost', () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 API endpoints available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();