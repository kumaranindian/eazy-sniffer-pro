# API Sniffer Backend - License Validation Server

Backend API for license validation and Stripe webhook handling.

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Firebase

Make sure you have Firebase CLI installed:

```bash
npm install -g firebase-tools
firebase login
```

Update `.firebaserc` with your Firebase project ID.

### 3. Set Environment Variables

Create a `.env` file (for local testing):

```env
FIREBASE_PROJECT_ID=fournotfouraaps
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
ADMIN_API_KEY=a-long-random-string
```

For production, set environment variables in Firebase:

```bash
firebase functions:config:set stripe.secret_key="sk_live_xxxxx"
firebase functions:config:set stripe.webhook_secret="whsec_xxxxx"
firebase functions:config:set admin.key="a-long-random-string"
```

Both secrets are required:
- **`STRIPE_WEBHOOK_SECRET`**: `/stripe/webhook` checks the `Stripe-Signature` header against it and rejects anything unsigned or tampered with (HTTP 400).
- **`ADMIN_API_KEY`**: `/license/activate`, `/license/deactivate` and `/license/renew` require the header `x-admin-key: <ADMIN_API_KEY>`. Without it they return 401. If no key is configured they return 503. Call them only from your own server or scripts, never from a browser or the extension.

## Development

### Run Locally

```bash
npm run serve
```

This will start the Firebase emulator at `http://localhost:5001/fournotfouraaps/us-central1/api`

### Test Endpoints

**Validate License:**
```bash
curl -X POST http://localhost:5001/fournotfouraaps/us-central1/api/license/validate \
  -H "Content-Type: application/json" \
  -d '{"key":"404APP-00000000-000000","extensionVersion":"1.0.0"}'
```

**Health Check:**
```bash
curl http://localhost:5001/fournotfouraaps/us-central1/api/health
```

## Deployment

### Deploy to Firebase

```bash
npm run deploy
```

This will deploy the functions to:
`https://us-central1-fournotfouraaps.cloudfunctions.net/api`

### Update Frontend

After deployment, update the `LICENSE_API_URL` in:
`src/types/licenseTypes.ts`

```typescript
export const LICENSE_API_URL = 'https://us-central1-fournotfouraaps.cloudfunctions.net/api';
```

## API Endpoints

### POST /license/validate

Validates a license key.

**Request:**
```json
{
  "key": "404APP-00000000-000000",
  "extensionVersion": "1.0.0"
}
```

**Response (Valid):**
```json
{
  "valid": true,
  "plan": "pro_monthly",
  "expires": "2025-12-31T23:59:59Z",
  "features": ["export", "websocket", "replay", "code_gen"],
  "email": "user@example.com"
}
```

**Response (Invalid):**
```json
{
  "valid": false,
  "plan": "free",
  "expires": null,
  "features": [],
  "error": "License key not found"
}
```

### POST /license/activate

Creates a new license after payment. **Admin only**: send the `x-admin-key` header. The Stripe webhook already creates licenses on `checkout.session.completed`, so this route is only for manual grants.

**Request:**
```json
{
  "userId": "user123",
  "email": "user@example.com",
  "plan": "pro_monthly",
  "stripeSubscriptionId": "sub_xxxxx",
  "stripeCustomerId": "cus_xxxxx"
}
```

**Response:**
```json
{
  "success": true,
  "licenseKey": "404APP-00000000-000000",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

### POST /stripe/webhook

Handles Stripe webhook events.

**Events:**
- `checkout.session.completed` - Create license
- `customer.subscription.updated` - Update license
- `customer.subscription.deleted` - Deactivate license
- `invoice.payment_succeeded` - Renew license
- `invoice.payment_failed` - Mark license as inactive

## Firestore Structure

### Collection: `licenses`

Document ID: License Key (e.g., `404APP-00000000-000000`)

```json
{
  "userId": "user123",
  "email": "user@example.com",
  "plan": "pro_monthly",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "expiresAt": "2025-01-01T00:00:00Z",
  "stripeSubscriptionId": "sub_xxxxx",
  "stripeCustomerId": "cus_xxxxx",
  "features": ["export", "websocket", "replay"]
}
```

### Collection: `users`

Document ID: User ID

```json
{
  "email": "user@example.com",
  "licenseKey": "404APP-00000000-000000",
  "currentPlan": "pro_monthly",
  "stripeCustomerId": "cus_xxxxx",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Testing License Keys

For testing, you can manually create license keys in Firestore:

1. Go to Firebase Console > Firestore
2. Create a document in `licenses` collection
3. Use the license key format: `404APP-00000000-000000`
4. Set required fields (see structure above)

## Security

- CORS is configured to allow all origins (required for Chrome extensions)
- Stripe webhook signatures should be verified in production
- Firestore security rules should be configured to prevent unauthorized access

## Monitoring

- View logs: `firebase functions:log`
- Monitor in Firebase Console: Functions > Logs
- Set up alerts for errors and performance issues

## Troubleshooting

**Issue: "Unable to validate license"**
- Check if the backend is deployed
- Verify the LICENSE_API_URL in frontend
- Check Firebase Functions logs for errors

**Issue: License validation fails**
- Verify license key format
- Check if license exists in Firestore
- Ensure license is active and not expired

**Issue: CORS errors**
- CORS is set to allow all origins
- Check browser console for specific errors
- Verify request headers
