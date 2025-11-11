# Firestore Security Rules Setup

The error you're seeing is likely due to Firestore security rules blocking writes. Follow these steps to fix it:

## Step 1: Open Firestore Console

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **local-bite-15b89**
3. Click on **Firestore Database** in the left menu
4. Click on the **Rules** tab

## Step 2: Update Security Rules

Replace the default rules with these rules that allow authenticated users to read/write their own data:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read and write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Dishes collection - anyone can read, only providers can write
    match /dishes/{dishId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && 
        request.resource.data.providerId == request.auth.uid;
      allow update, delete: if request.auth != null && 
        resource.data.providerId == request.auth.uid;
    }
    
    // Orders collection - buyers can create, authenticated users can read all orders (needed to filter ordered dishes)
    match /orders/{orderId} {
      // Buyers can create orders
      allow create: if request.auth != null && 
        request.resource.data.buyerId == request.auth.uid;
      // Authenticated users can read all orders (needed to filter out ordered dishes from buyer/provider views)
      allow read: if request.auth != null;
      // Providers can update order status for their own orders
      allow update: if request.auth != null && 
        resource.data.providerId == request.auth.uid;
    }
    
    // For development/testing, you can use these more permissive rules:
    // WARNING: Only use in development, not production!
    // match /users/{document=**} {
    //   allow read, write: if request.auth != null;
    // }
    // match /dishes/{document=**} {
    //   allow read, write: if request.auth != null;
    // }
    // match /orders/{document=**} {
    //   allow read, write: if request.auth != null;
    // }
  }
}
```

## Step 3: Publish the Rules

1. Click **Publish** button
2. Wait for the rules to be deployed (usually takes a few seconds)

## Step 4: Test Again

1. Rebuild and run your Android app
2. Try registering again
3. The error should be resolved

## Alternative: Test Mode (Development Only)

If you want to test quickly without setting up rules, you can temporarily use test mode:

1. In Firestore Console → Rules tab
2. You'll see a message about "Test mode"
3. Click "Start in test mode" (if available)
4. **WARNING**: This allows anyone to read/write. Only use for development!

Test mode rules look like this:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2024, 12, 31);
    }
  }
}
```

## Verify Authentication is Enabled

Also make sure Email/Password authentication is enabled:

1. Go to **Authentication** → **Sign-in method**
2. Make sure **Email/Password** is enabled
3. Click **Save** if you made any changes

## Check Logs

If errors persist, check the Android Studio Logcat for detailed error messages. Look for:
- Firebase initialization errors
- Firestore permission errors
- Network errors

