# MyApp - WebView App with React/React Native

This application runs in an Android WebView and includes:
1. **Welcome Page** - Users can choose between Buyer or Provider
2. **Login/Register** - Authentication for both user types using Firebase
3. **Coming Soon Page** - Displayed after successful login/registration with session management

## Setup Instructions

### 1. Firebase Configuration

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication (Email/Password method)
3. Create a Firestore database
4. Update Firebase configuration in:
   - `firebase.config.js` (for React Native version)
   - `web/app.js` (for WebView version) - Update the `firebaseConfig` object

### 2. Running the WebView App

#### Option A: Using Web Version (Recommended for WebView)

1. Serve the web folder using a local server:
```bash
cd rn-app/MyApp/web
# Using Python 3
python -m http.server 8080

# Or using Node.js http-server
npx http-server -p 8080
```

2. Update `MainActivity.kt` to use the correct URL:
   - For emulator: `http://10.0.2.2:8080/index.html`
   - For device: Use your computer's local IP (e.g., `http://192.168.1.100:8080/index.html`)

3. Run the Android app from Android Studio

#### Option B: Using React Native (Native)

1. Install dependencies:
```bash
cd rn-app/MyApp
npm install
```

2. Start Metro bundler:
```bash
npm start
```

3. Update `MainActivity.kt` to load from Metro bundler
4. Run the Android app

### 3. Production Setup

For production, you can:
1. Bundle the web files and include them in Android assets
2. Or deploy the web app to a server and load it via URL

## Project Structure

```
rn-app/MyApp/
├── App.js                 # React Native main app component
├── firebase.config.js     # Firebase configuration (React Native)
├── web/
│   ├── index.html         # Web entry point for WebView
│   └── app.js             # Web app (React-based, works in WebView)
├── src/
│   └── screens/
│       ├── WelcomeScreen.js      # Welcome page
│       ├── AuthScreen.js         # Login/Register screen
│       └── ComingSoonScreen.js   # Coming soon page
└── package.json
```

## Features

- **Session Management**: Uses localStorage (web) or AsyncStorage (React Native)
- **Firebase Integration**: Authentication and Firestore for user data
- **User Types**: Separate flows for Buyer and Provider
- **Responsive Design**: Works on mobile devices

## Notes

- The web version (`web/app.js`) is recommended for WebView as it works directly in browsers
- The React Native version requires native modules and works best when run natively
- Update Firebase configuration in both `firebase.config.js` and `web/app.js`
- For production, consider bundling and minifying the web assets

