# Quick Setup Guide

## Prerequisites
- Android Studio installed
- Node.js installed (for serving web files)
- Firebase account

## Step-by-Step Setup

### 1. Configure Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable **Authentication** → **Email/Password** sign-in method
4. Create a **Firestore Database** (start in test mode for development)
5. Get your Firebase config from Project Settings → General → Your apps → Web app

### 2. Update Firebase Configuration

Update the Firebase config in **two places**:

**File 1:** `rn-app/MyApp/web/app.js`
- Find the `firebaseConfig` object (around line 8)
- Replace all `YOUR_*` placeholders with your actual Firebase values

**File 2:** `rn-app/MyApp/firebase.config.js` (if using React Native)
- Replace all `YOUR_*` placeholders with your actual Firebase values

### 3. Run the WebView App

#### Quick Start (Web Version - Recommended)

1. Open a terminal in `rn-app/MyApp/web` directory
2. Start a local server:
   ```bash
   # Option 1: Python
   python -m http.server 8080
   
   # Option 2: Node.js
   npx http-server -p 8080
   ```

3. Open Android Studio
4. Open the project (root directory: `MyApplication2`)
5. Update `app/src/main/java/com/example/myapplication/MainActivity.kt`:
   - For Android Emulator: URL should be `http://10.0.2.2:8080/index.html`
   - For Physical Device: Replace `10.0.2.2` with your computer's local IP address
     - Find your IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
     - Example: `http://192.168.1.100:8080/index.html`

6. Run the app from Android Studio (click the green play button)

### 4. Test the App

1. **Welcome Screen**: Choose Buyer or Provider
2. **Register**: Create a new account with email and password
3. **Login**: Use your credentials to login
4. **Coming Soon**: You should see the coming soon page with your user info
5. **Logout**: Test the logout functionality

## Troubleshooting

### WebView shows blank page
- Make sure the local server is running on port 8080
- Check that the URL in `MainActivity.kt` matches your setup
- For physical devices, ensure your phone and computer are on the same network
- Check Android Studio Logcat for errors

### Firebase errors
- Verify Firebase config is correct in both files
- Ensure Email/Password authentication is enabled in Firebase Console
- Check that Firestore database is created

### Can't connect to server
- For emulator: Use `10.0.2.2` (this is the emulator's alias for localhost)
- For device: Use your computer's actual IP address
- Ensure firewall allows connections on port 8080

## Next Steps

- Customize the UI styling in `web/app.js`
- Add more features to the Coming Soon page
- Set up production deployment
- Add error handling and loading states

