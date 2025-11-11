// Web-compatible version for WebView
const { useState, useEffect } = React;

// Firebase configuration - Update with your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBMDUWDw2lRlNFPtQJaLUWikbhJ60ZmArQ",
  authDomain: "local-bite-15b89.firebaseapp.com",
  projectId: "local-bite-15b89",
  storageBucket: "local-bite-15b89.appspot.com",
  messagingSenderId: "623610291491",
  appId: "1:623610291491:android:d713d83d2a739518945896"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Session management
const SessionManager = {
  async setUserData(data) {
    try {
      localStorage.setItem('userData', JSON.stringify(data));
    } catch (error) {
      console.error('Error saving session:', error);
    }
  },
  async getUserData() {
    try {
      const data = localStorage.getItem('userData');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error loading session:', error);
      return null;
    }
  },
  async clearUserData() {
    try {
      localStorage.removeItem('userData');
    } catch (error) {
      console.error('Error clearing session:', error);
    }
  }
};

// Welcome Screen
function WelcomeScreen({ onSelectUserType }) {
  return React.createElement('div', { style: styles.container },
    React.createElement('div', { style: styles.content },
      React.createElement('h1', { style: styles.title }, 'Welcome'),
      React.createElement('p', { style: styles.subtitle }, 'Choose your role to continue'),
      React.createElement('div', { style: styles.buttonContainer },
        React.createElement('button', {
          style: { ...styles.button, ...styles.buyerButton },
          onClick: () => onSelectUserType('Buyer')
        },
          React.createElement('div', { style: styles.buttonText }, 'Buyer'),
          React.createElement('div', { style: styles.buttonSubtext }, 'I want to purchase services')
        ),
        React.createElement('button', {
          style: { ...styles.button, ...styles.providerButton },
          onClick: () => onSelectUserType('Provider')
        },
          React.createElement('div', { style: styles.buttonText }, 'Provider'),
          React.createElement('div', { style: styles.buttonSubtext }, 'I want to offer services')
        )
      )
    )
  );
}

// Auth Screen
function AuthScreen({ userType, onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email || !password) {
      alert('Please fill in all fields');
      return;
    }
    if (!isLogin && password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    if (!isLogin && !name) {
      alert('Please enter your name');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        const userDoc = await db.collection('users').doc(user.uid).get();
        const userData = userDoc.data();
        
        await SessionManager.setUserData({
          uid: user.uid,
          email: user.email,
          name: userData?.name || '',
          userType: userData?.userType || userType,
        });
        onAuthSuccess();
      } else {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        await db.collection('users').doc(user.uid).set({
          name: name,
          email: email,
          userType: userType,
          createdAt: new Date().toISOString(),
        });
        
        await SessionManager.setUserData({
          uid: user.uid,
          email: user.email,
          name: name,
          userType: userType,
        });
        onAuthSuccess();
      }
    } catch (error) {
      let errorMessage = 'An error occurred';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password';
      }
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return React.createElement('div', { style: styles.container },
    React.createElement('div', { style: styles.content },
      React.createElement('h1', { style: styles.title },
        `${isLogin ? 'Login' : 'Register'} as ${userType}`
      ),
      !isLogin && React.createElement('input', {
        style: styles.input,
        placeholder: 'Full Name',
        value: name,
        onChange: (e) => setName(e.target.value),
      }),
      React.createElement('input', {
        style: styles.input,
        type: 'email',
        placeholder: 'Email',
        value: email,
        onChange: (e) => setEmail(e.target.value),
      }),
      React.createElement('input', {
        style: styles.input,
        type: 'password',
        placeholder: 'Password',
        value: password,
        onChange: (e) => setPassword(e.target.value),
      }),
      !isLogin && React.createElement('input', {
        style: styles.input,
        type: 'password',
        placeholder: 'Confirm Password',
        value: confirmPassword,
        onChange: (e) => setConfirmPassword(e.target.value),
      }),
      React.createElement('button', {
        style: { ...styles.button, ...(loading && styles.buttonDisabled) },
        onClick: handleAuth,
        disabled: loading
      }, loading ? 'Loading...' : (isLogin ? 'Login' : 'Register')),
      React.createElement('button', {
        style: styles.switchButton,
        onClick: () => setIsLogin(!isLogin)
      }, isLogin ? "Don't have an account? Register" : 'Already have an account? Login')
    )
  );
}

// Coming Soon Screen
function ComingSoonScreen({ userData, onLogout }) {
  const handleLogout = async () => {
    if (confirm('Are you sure you want to logout?')) {
      try {
        await auth.signOut();
        await SessionManager.clearUserData();
        onLogout();
      } catch (error) {
        alert('Failed to logout');
      }
    }
  };

  return React.createElement('div', { style: styles.container },
    React.createElement('div', { style: styles.content },
      React.createElement('div', { style: styles.header },
        React.createElement('h1', { style: styles.welcomeText }, 'Welcome back!'),
        userData && React.createElement('div', null,
          React.createElement('p', { style: styles.nameText }, userData.name || userData.email),
          React.createElement('p', { style: styles.typeText },
            userData.userType === 'Buyer' ? '👤 Buyer' : '🏢 Provider'
          )
        )
      ),
      React.createElement('div', { style: styles.comingSoonContainer },
        React.createElement('h1', { style: styles.comingSoonTitle }, 'Coming Soon'),
        React.createElement('p', { style: styles.comingSoonText },
          "We're working hard to bring you an amazing experience. Stay tuned!"
        )
      ),
      React.createElement('button', {
        style: styles.logoutButton,
        onClick: handleLogout
      }, 'Logout')
    )
  );
}

// Main App
function App() {
  const [currentScreen, setCurrentScreen] = useState('welcome');
  const [userType, setUserType] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    const data = await SessionManager.getUserData();
    if (data) {
      setUserData(data);
      setCurrentScreen('comingSoon');
    }
    setLoading(false);
  };

  if (loading) {
    return React.createElement('div', { style: styles.container },
      React.createElement('div', { style: styles.content },
        React.createElement('p', null, 'Loading...')
      )
    );
  }

  if (currentScreen === 'welcome') {
    return React.createElement(WelcomeScreen, {
      onSelectUserType: (type) => {
        setUserType(type);
        setCurrentScreen('auth');
      }
    });
  }

  if (currentScreen === 'auth') {
    return React.createElement(AuthScreen, {
      userType: userType,
      onAuthSuccess: () => {
        checkAuthStatus();
        setCurrentScreen('comingSoon');
      }
    });
  }

  if (currentScreen === 'comingSoon') {
    return React.createElement(ComingSoonScreen, {
      userData: userData,
      onLogout: () => {
        setUserData(null);
        setCurrentScreen('welcome');
      }
    });
  }
}

// Styles
const styles = {
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    width: '100%',
    height: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    boxSizing: 'border-box',
  },
  content: {
    width: '100%',
    maxWidth: '400px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  title: {
    fontSize: '42px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '10px',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: '18px',
    color: '#666',
    marginBottom: '50px',
    textAlign: 'center',
  },
  buttonContainer: {
    width: '100%',
  },
  button: {
    backgroundColor: '#fff',
    padding: '24px',
    borderRadius: '12px',
    marginBottom: '20px',
    width: '100%',
    border: 'none',
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  buyerButton: {
    borderLeft: '4px solid #4CAF50',
  },
  providerButton: {
    borderLeft: '4px solid #2196F3',
  },
  buttonText: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px',
  },
  buttonSubtext: {
    fontSize: '14px',
    color: '#666',
  },
  input: {
    backgroundColor: '#fff',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '16px',
    border: '1px solid #ddd',
    width: '100%',
    boxSizing: 'border-box',
  },
  buttonDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  switchButton: {
    marginTop: '20px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#2196F3',
    fontSize: '16px',
    cursor: 'pointer',
  },
  header: {
    textAlign: 'center',
    marginBottom: '50px',
  },
  welcomeText: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '10px',
  },
  nameText: {
    fontSize: '22px',
    color: '#666',
    marginBottom: '5px',
  },
  typeText: {
    fontSize: '18px',
    color: '#2196F3',
    fontWeight: '600',
  },
  comingSoonContainer: {
    backgroundColor: '#fff',
    padding: '40px',
    borderRadius: '12px',
    textAlign: 'center',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    width: '100%',
  },
  comingSoonTitle: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '20px',
  },
  comingSoonText: {
    fontSize: '16px',
    color: '#666',
    lineHeight: '24px',
  },
  logoutButton: {
    marginTop: '40px',
    padding: '12px 30px',
    borderRadius: '8px',
    backgroundColor: '#f44336',
    color: '#fff',
    fontSize: '16px',
    fontWeight: 'bold',
    border: 'none',
    cursor: 'pointer',
  },
};

// Render the app
ReactDOM.render(React.createElement(App), document.getElementById('root'));

