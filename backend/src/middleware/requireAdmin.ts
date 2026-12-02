import { timingSafeEqual } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { getSecret } from '../config';

/**
 * Restricts a route to trusted callers (your own server or scripts) that send the admin key:
 *   x-admin-key: <ADMIN_API_KEY>
 * Configure with the ADMIN_API_KEY env var or `firebase functions:config:set admin.key="..."`.
 * Fails closed: if no key is configured, the route is unavailable.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const expected = getSecret('ADMIN_API_KEY', 'admin', 'key');
  if (!expected) {
    res.status(503).json({ success: false, error: 'Admin endpoints are not configured' });
    return;
  }

  const provided = req.header('x-admin-key') || '';
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }
  next();
}
