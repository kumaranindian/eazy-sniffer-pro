import * as admin from 'firebase-admin';

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp();
}

export const firestore = admin.firestore();
export const auth = admin.auth();

// Configure Firestore settings
firestore.settings({
  ignoreUndefinedProperties: true,
});
