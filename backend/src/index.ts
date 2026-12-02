import * as functions from 'firebase-functions';
import express from 'express';
import cors from 'cors';
import licenseRoutes from './routes/license';
import stripeRoutes from './routes/stripe';

const app = express();

// CORS configuration - allow all origins for Chrome extensions
app.use(cors({
  origin: true, // Allow all origins (required for Chrome extensions)
  credentials: true,
}));

// Parse JSON bodies
app.use(express.json());

// Routes
app.use('/license', licenseRoutes);
app.use('/stripe', stripeRoutes);

// Health check
app.get('/health', (req: express.Request, res: express.Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'API Sniffer License Server',
  });
});

// Root endpoint
app.get('/', (req: express.Request, res: express.Response) => {
  res.json({ 
    message: 'API Sniffer License Server',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      validateLicense: 'POST /license/validate',
      activateLicense: 'POST /license/activate (admin only)',
      stripeWebhook: 'POST /stripe/webhook',
    },
  });
});

// Export the Express app as a Firebase Function
export const api = functions.https.onRequest(app);
