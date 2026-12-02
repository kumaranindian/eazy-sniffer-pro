import { Router, Request, Response } from 'express';
import { LicenseService } from '../services/licenseService';
import {
  LicenseValidationRequest,
  LicenseActivationRequest,
} from '../models/types';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

/**
 * POST /api/license/validate
 * Validate a license key
 */
router.post('/validate', async (req: Request, res: Response) => {
  try {
    const { key, extensionVersion } = req.body as LicenseValidationRequest;
    
    if (!key) {
      return res.status(400).json({
        valid: false,
        plan: 'free',
        expires: null,
        features: [],
        error: 'License key is required',
      });
    }
    
    console.log(`Validating license: ${key.substring(0, 10)}... (version: ${extensionVersion})`);
    
    const result = await LicenseService.validateLicense(key);
    
    return res.json(result);
  } catch (error) {
    console.error('License validation error:', error);
    return res.status(500).json({
      valid: false,
      plan: 'free',
      expires: null,
      features: [],
      error: 'Internal server error',
    });
  }
});

/**
 * POST /api/license/activate  (admin only: x-admin-key header)
 * Create a new license after payment
 */
router.post('/activate', requireAdmin, async (req: Request, res: Response) => {
  try {
    const data = req.body as LicenseActivationRequest;
    
    if (!data.userId || !data.email || !data.plan) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
      });
    }
    
    console.log(`Creating license for user: ${data.email} (plan: ${data.plan})`);
    
    const result = await LicenseService.createLicense(data);
    
    return res.json(result);
  } catch (error) {
    console.error('License activation error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * POST /api/license/deactivate  (admin only: x-admin-key header)
 * Deactivate a license
 */
router.post('/deactivate', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { key } = req.body;
    
    if (!key) {
      return res.status(400).json({
        success: false,
        error: 'License key is required',
      });
    }
    
    await LicenseService.deactivateLicense(key);
    
    return res.json({ success: true });
  } catch (error) {
    console.error('License deactivation error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * POST /api/license/renew  (admin only: x-admin-key header)
 * Renew a license
 */
router.post('/renew', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { key, plan } = req.body;
    
    if (!key || !plan) {
      return res.status(400).json({
        success: false,
        error: 'License key and plan are required',
      });
    }
    
    await LicenseService.renewLicense(key, plan);
    
    return res.json({ success: true });
  } catch (error) {
    console.error('License renewal error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

export default router;
