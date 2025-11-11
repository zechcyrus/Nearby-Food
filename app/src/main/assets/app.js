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
let auth, db;
try {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  
  // Enable offline persistence (optional)
  db.enablePersistence().catch((err) => {
    if (err.code === 'failed-precondition') {
      console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
    } else if (err.code === 'unimplemented') {
      console.warn('The current browser does not support all of the features required for persistence.');
    }
  });
  
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase initialization error:', error);
  alert('Failed to initialize Firebase. Please check your configuration.');
}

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
    React.createElement('div', { style: styles.welcomeWrapper },
      React.createElement('h1', { style: styles.title }, 'Local Bite'),
      React.createElement('p', { style: styles.subtitle }, 'Choose your role to continue'),
      React.createElement('div', { style: styles.buttonContainer },
        React.createElement('button', {
          style: { ...styles.button, ...styles.buyerButton },
          onClick: () => onSelectUserType('Buyer'),
          onMouseEnter: (e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 20px rgba(255, 193, 7, 0.2)'; },
          onMouseLeave: (e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'; }
        },
          React.createElement('div', { style: styles.buttonContent },
            React.createElement('div', { style: styles.buttonText }, 'Buyer'),
            React.createElement('div', { style: styles.buttonSubtext }, 'I want to purchase services')
          )
        ),
        React.createElement('button', {
          style: { ...styles.button, ...styles.providerButton },
          onClick: () => onSelectUserType('Provider'),
          onMouseEnter: (e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 20px rgba(255, 193, 7, 0.2)'; },
          onMouseLeave: (e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'; }
        },
          React.createElement('div', { style: styles.buttonContent },
            React.createElement('div', { style: styles.buttonText }, 'Provider'),
            React.createElement('div', { style: styles.buttonSubtext }, 'I want to offer services')
          )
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
        
        let userData = null;
        try {
          const userDoc = await db.collection('users').doc(user.uid).get();
          userData = userDoc.data();
        } catch (dbError) {
          console.error('Error fetching user data:', dbError);
          alert('Error fetching user data. Please try again.');
          setLoading(false);
          return;
        }
        
        // Validate user type - ensure user is logging in with correct account type
        const storedUserType = userData?.userType;
        if (!storedUserType) {
          alert('Account type not found. Please contact support.');
          setLoading(false);
          return;
        }
        
        if (storedUserType !== userType) {
          alert(`This account is registered as ${storedUserType}. Please login from the ${storedUserType} section.`);
          setLoading(false);
          return;
        }
        
        await SessionManager.setUserData({
          uid: user.uid,
          email: user.email,
          name: userData?.name || '',
          userType: storedUserType,
        });
        onAuthSuccess();
      } else {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        try {
          await db.collection('users').doc(user.uid).set({
            name: name,
            email: email,
            userType: userType,
            createdAt: new Date().toISOString(),
          });
        } catch (dbError) {
          console.error('Error saving user data to Firestore:', dbError);
          // If Firestore write fails, still save session but show warning
          alert('Account created but could not save profile. Please check Firestore permissions.');
        }
        
        await SessionManager.setUserData({
          uid: user.uid,
          email: user.email,
          name: name,
          userType: userType,
        });
        onAuthSuccess();
      }
    } catch (error) {
      console.error('Authentication error:', error);
      let errorMessage = 'An error occurred';
      
      // Auth errors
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
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later.';
      } else if (error.code) {
        // Show the actual error code for debugging
        errorMessage = `Error: ${error.code}. ${error.message || ''}`;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return React.createElement('div', { style: styles.container },
      React.createElement('div', { style: styles.authCard },
      React.createElement('div', { style: styles.authHeader },
        React.createElement('h1', { style: styles.authTitle },
          `${isLogin ? 'Sign In' : 'Create Account'}`
        ),
        React.createElement('p', { style: styles.authSubtitle },
          isLogin ? 'Welcome back! Please sign in to continue' : 'Create your account to get started'
        )
      ),
      React.createElement('div', { style: styles.formContainer },
        !isLogin && React.createElement('div', { style: styles.inputGroup },
          React.createElement('label', { style: styles.label }, 'Full Name'),
          React.createElement('input', {
            style: styles.input,
            placeholder: 'Enter your full name',
            value: name,
            onChange: (e) => setName(e.target.value),
          })
        ),
        React.createElement('div', { style: styles.inputGroup },
          React.createElement('label', { style: styles.label }, 'Email'),
          React.createElement('input', {
            style: styles.input,
            type: 'email',
            placeholder: 'Enter your email',
            value: email,
            onChange: (e) => setEmail(e.target.value),
          })
        ),
        React.createElement('div', { style: styles.inputGroup },
          React.createElement('label', { style: styles.label }, 'Password'),
          React.createElement('input', {
            style: styles.input,
            type: 'password',
            placeholder: 'Enter your password',
            value: password,
            onChange: (e) => setPassword(e.target.value),
          })
        ),
        !isLogin && React.createElement('div', { style: styles.inputGroup },
          React.createElement('label', { style: styles.label }, 'Confirm Password'),
          React.createElement('input', {
            style: styles.input,
            type: 'password',
            placeholder: 'Confirm your password',
            value: confirmPassword,
            onChange: (e) => setConfirmPassword(e.target.value),
          })
        ),
        React.createElement('button', {
          style: { ...styles.primaryButton, ...(loading && styles.buttonDisabled) },
          onClick: handleAuth,
          disabled: loading,
          onMouseEnter: (e) => { if (!loading) { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 20px rgba(255, 193, 7, 0.4)'; } },
          onMouseLeave: (e) => { if (!loading) { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 12px rgba(255, 193, 7, 0.3)'; } }
        }, loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')),
        React.createElement('button', {
          style: styles.switchButton,
          onClick: () => setIsLogin(!isLogin)
        }, 
          isLogin ? [
            "Don't have an account? ",
            React.createElement('span', { key: 'link', style: styles.switchLink }, 'Register')
          ] : [
            'Already have an account? ',
            React.createElement('span', { key: 'link', style: styles.switchLink }, 'Login')
          ]
        )
      )
    )
  );
}

// Upload Dish Form Component
function UploadDishForm({ userData, onUploadSuccess }) {
  const [dishName, setDishName] = useState('');
  const [foodType, setFoodType] = useState('Veg');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!dishName || !description || !address || !price || !imageFile) {
      alert('Please fill all fields and take a photo');
      return;
    }

    // Validate price
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert('Please enter a valid price');
      return;
    }

    setLoading(true);
    try {
      // Convert image to base64 for storage (in production, use Firebase Storage)
      const reader = new FileReader();
      reader.onloadend = async () => {
        const imageBase64 = reader.result;

        // Save dish to Firestore
        const dishData = {
          name: dishName,
          foodType: foodType,
          description: description,
          address: address,
          price: parseFloat(price),
          image: imageBase64,
          providerId: userData.uid,
          providerName: userData.name || userData.email,
          createdAt: new Date().toISOString(),
        };

        await db.collection('dishes').add(dishData);
        
        alert('Dish uploaded successfully!');
        // Reset form
        setDishName('');
        setFoodType('Veg');
        setDescription('');
        setAddress('');
        setPrice('');
        setImagePreview(null);
        setImageFile(null);
        const imageInput = document.getElementById('dishImageInput');
        if (imageInput) {
          imageInput.value = '';
        }
        // Notify parent to refresh dishes list
        if (onUploadSuccess) {
          onUploadSuccess();
        }
      };
      reader.readAsDataURL(imageFile);
    } catch (error) {
      console.error('Error uploading dish:', error);
      alert('Failed to upload dish. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return React.createElement('div', { style: styles.uploadForm },
    React.createElement('h2', { style: styles.sectionTitle }, 'Upload Dish'),
    
    // Image Capture
    React.createElement('div', { style: styles.imageUploadSection },
      React.createElement('label', { style: styles.imageLabel }, 'Dish Photo'),
      React.createElement('input', {
        id: 'dishImageInput',
        type: 'file',
        accept: 'image/*',
        capture: 'environment',
        style: { display: 'none' },
        onChange: handleImageChange
      }),
      React.createElement('div', { style: styles.imagePreviewContainer },
        imagePreview ? 
          React.createElement('img', { src: imagePreview, style: styles.imagePreview, alt: 'Dish preview' }) :
          React.createElement('div', { style: styles.imagePlaceholder },
            React.createElement('p', { style: styles.imagePlaceholderText }, 'Tap to take photo')
          ),
        React.createElement('button', {
          type: 'button',
          style: styles.cameraButton,
          onClick: () => document.getElementById('dishImageInput').click()
        }, 
          imagePreview ? 'Change Photo' : 'Take Photo'
        )
      )
    ),

    // Form Fields
    React.createElement('div', { style: styles.formGroup },
      React.createElement('label', { style: styles.label }, 'Dish Name *'),
      React.createElement('input', {
        style: styles.input,
        type: 'text',
        placeholder: 'Enter dish name',
        value: dishName,
        onChange: (e) => setDishName(e.target.value)
      })
    ),

    React.createElement('div', { style: styles.formGroup },
      React.createElement('label', { style: styles.label }, 'Type *'),
      React.createElement('div', { style: styles.checkboxGroup },
        React.createElement('label', { style: styles.checkboxLabel },
          React.createElement('input', {
            type: 'radio',
            name: 'foodType',
            value: 'Veg',
            checked: foodType === 'Veg',
            onChange: () => setFoodType('Veg'),
            style: styles.radioInput
          }),
          React.createElement('span', { style: styles.checkboxText }, 'Veg')
        ),
        React.createElement('label', { style: styles.checkboxLabel },
          React.createElement('input', {
            type: 'radio',
            name: 'foodType',
            value: 'Non-Veg',
            checked: foodType === 'Non-Veg',
            onChange: () => setFoodType('Non-Veg'),
            style: styles.radioInput
          }),
          React.createElement('span', { style: styles.checkboxText }, 'Non-Veg')
        )
      )
    ),

    React.createElement('div', { style: styles.formGroup },
      React.createElement('label', { style: styles.label }, 'Description *'),
      React.createElement('textarea', {
        style: styles.textarea,
        placeholder: 'Enter dish description',
        value: description,
        onChange: (e) => setDescription(e.target.value),
        rows: 4
      })
    ),

    React.createElement('div', { style: styles.formGroup },
      React.createElement('label', { style: styles.label }, 'Address *'),
      React.createElement('input', {
        style: styles.input,
        type: 'text',
        placeholder: 'Enter your address',
        value: address,
        onChange: (e) => setAddress(e.target.value)
      })
    ),

    React.createElement('div', { style: styles.formGroup },
      React.createElement('label', { style: styles.label }, 'Price *'),
      React.createElement('div', { style: styles.priceInputContainer },
        React.createElement('span', { style: styles.currencySymbol }, '₹'),
        React.createElement('input', {
          style: styles.priceInput,
          type: 'number',
          placeholder: '0.00',
          value: price,
          onChange: (e) => setPrice(e.target.value),
          min: '0',
          step: '0.01'
        })
      )
    ),

    React.createElement('button', {
      style: { ...styles.primaryButton, ...(loading && styles.buttonDisabled) },
      onClick: handleUpload,
      disabled: loading
    }, 
      loading ? 'Uploading...' : 'Upload Dish'
    )
  );
}

// Dish Detail Page Component
function DishDetailPage({ dish, onBack, onAddToCart, onBuyNow }) {
  return React.createElement('div', { style: styles.dishDetailPageContainer },
    React.createElement('div', { style: styles.dishDetailHeader },
      React.createElement('button', {
        style: styles.backButtonHeader,
        onClick: onBack
      }, '← Back')
    ),
    dish.image && React.createElement('img', {
      src: dish.image,
      style: styles.dishDetailImage,
      alt: dish.name,
      onError: (e) => {
        e.target.style.display = 'none';
        console.error('Image failed to load:', dish.image);
      }
    }),
    React.createElement('div', { style: styles.dishDetailContent },
      React.createElement('div', { style: styles.dishDetailInfo },
        React.createElement('h1', { style: styles.dishDetailName }, dish.name),
        React.createElement('div', { style: styles.dishDetailPriceRow },
          React.createElement('div', { style: styles.dishDetailPrice }, `₹${dish.price?.toFixed(2) || '0.00'}`),
          React.createElement('div', { style: styles.dishTypeBadge },
            dish.foodType === 'Veg' ? 'Veg' : 'Non-Veg'
          )
        ),
        React.createElement('p', { style: styles.dishDetailDescription }, dish.description),
        React.createElement('div', { style: styles.dishDetailMeta },
          React.createElement('div', { style: styles.dishDetailMetaItem },
            React.createElement('span', { style: styles.metaLabel }, 'Provider'),
            React.createElement('span', { style: styles.metaValue }, dish.providerName)
          ),
          React.createElement('div', { style: styles.dishDetailMetaItem },
            React.createElement('span', { style: styles.metaLabel }, 'Address'),
            React.createElement('span', { style: styles.metaValue }, dish.address)
          )
        )
      ),
      React.createElement('div', { style: styles.dishDetailActions },
        React.createElement('button', {
          style: styles.secondaryButton,
          onClick: onAddToCart
        }, 'Add to Cart'),
        React.createElement('button', {
          style: styles.primaryButton,
          onClick: onBuyNow
        }, 'Buy Now')
      )
    )
  );
}

// Order Success Page Component
function OrderSuccessPage({ onBack }) {
  return React.createElement('div', { style: styles.orderSuccessContainer },
    React.createElement('div', { style: styles.orderSuccessIcon }, '✓'),
    React.createElement('h2', { style: styles.orderSuccessTitle }, 'Your order has been placed!'),
    React.createElement('p', { style: styles.orderSuccessText },
      'Thank you for your order. The provider will contact you soon.'
    ),
    React.createElement('button', {
      style: styles.backButton,
      onClick: onBack
    }, 'Back to Home')
  );
}

// Buyer Home Screen
function BuyerHomeScreen({ userData, onLogout }) {
  const [foodType, setFoodType] = useState('Veg');
  const [activeTab, setActiveTab] = useState('Home');
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);
  const [showOrderSuccess, setShowOrderSuccess] = useState(false);
  const [cart, setCart] = useState([]);

  useEffect(() => {
    if (activeTab === 'Home') {
      fetchDishes();
    }
    if (activeTab === 'Cart') {
      loadCart();
    }
  }, [activeTab, foodType]);

  // Load cart from localStorage
  const loadCart = () => {
    try {
      const savedCart = localStorage.getItem('cart_' + userData.uid);
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  // Save cart to localStorage
  const saveCart = (newCart) => {
    try {
      localStorage.setItem('cart_' + userData.uid, JSON.stringify(newCart));
      setCart(newCart);
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  const fetchDishes = async () => {
    setLoading(true);
    try {
      // Fetch dishes filtered by foodType and exclude ordered dishes
      const dishesSnapshot = await db.collection('dishes')
        .where('foodType', '==', foodType)
        .get();
      
      // Also fetch orders to filter out ordered dishes
      // Fetch all orders and filter in JavaScript to avoid Firestore index requirement
      const ordersSnapshot = await db.collection('orders').get();
      
      const orderedDishIds = new Set();
      ordersSnapshot.forEach(doc => {
        const order = doc.data();
        // Only consider pending or confirmed orders
        if (order.dishId && (order.status === 'pending' || order.status === 'confirmed')) {
          orderedDishIds.add(order.dishId);
        }
      });
      
      const dishesList = [];
      dishesSnapshot.forEach(doc => {
        const dish = { id: doc.id, ...doc.data() };
        // Only include dishes that are not ordered
        if (!orderedDishIds.has(dish.id)) {
          dishesList.push(dish);
        }
      });
      
      // Sort by createdAt in JavaScript (to avoid Firestore index requirement)
      dishesList.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA; // Descending order
      });
      
      setDishes(dishesList);
    } catch (error) {
      console.error('Error fetching dishes:', error);
      alert('Error loading dishes. Please check Firestore permissions.');
    } finally {
      setLoading(false);
    }
  };

  const handleDishClick = (dish) => {
    setSelectedDish(dish);
  };

  const handleAddToCart = () => {
    if (selectedDish) {
      const newCart = [...cart, selectedDish];
      saveCart(newCart);
      alert('Item added to cart!');
      setSelectedDish(null);
    }
  };

  const handleBuyNow = async () => {
    if (selectedDish) {
      try {
        // Create order
        const orderData = {
          dishId: selectedDish.id,
          dishName: selectedDish.name,
          dishImage: selectedDish.image,
          dishPrice: selectedDish.price,
          providerId: selectedDish.providerId,
          providerName: selectedDish.providerName,
          buyerId: userData.uid,
          buyerName: userData.name || userData.email,
          address: selectedDish.address,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };

        await db.collection('orders').add(orderData);
        
        // Remove dish from available dishes (it will be filtered out on next fetch)
        setShowOrderSuccess(true);
        setSelectedDish(null);
      } catch (error) {
        console.error('Error placing order:', error);
        alert('Failed to place order. Please try again.');
      }
    }
  };

  const handleRemoveFromCart = (dishId) => {
    const newCart = cart.filter(item => item.id !== dishId);
    saveCart(newCart);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Your cart is empty!');
      return;
    }

    try {
      // Create orders for all cart items
      const orderPromises = cart.map(dish => {
        const orderData = {
          dishId: dish.id,
          dishName: dish.name,
          dishImage: dish.image,
          dishPrice: dish.price,
          providerId: dish.providerId,
          providerName: dish.providerName,
          buyerId: userData.uid,
          buyerName: userData.name || userData.email,
          address: dish.address,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        return db.collection('orders').add(orderData);
      });

      await Promise.all(orderPromises);
      
      // Clear cart
      saveCart([]);
      setShowOrderSuccess(true);
    } catch (error) {
      console.error('Error placing orders:', error);
      alert('Failed to place orders. Please try again.');
    }
  };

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

  const renderContent = () => {
    // Show order success page
    if (showOrderSuccess) {
      return React.createElement(OrderSuccessPage, {
        onBack: () => {
          setShowOrderSuccess(false);
          setActiveTab('Home');
          fetchDishes();
        }
      });
    }

    // Show dish detail page
    if (selectedDish) {
      return React.createElement(DishDetailPage, {
        dish: selectedDish,
        onBack: () => {
          setSelectedDish(null);
          setActiveTab('Home');
        },
        onAddToCart: handleAddToCart,
        onBuyNow: handleBuyNow
      });
    }

    switch (activeTab) {
      case 'Home':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('div', { style: styles.titleRow },
            React.createElement('h2', { style: styles.sectionTitle }, 'Available Items'),
            React.createElement('button', {
              style: styles.refreshButton,
              onClick: fetchDishes,
              disabled: loading,
              title: 'Refresh'
            }, React.createElement('span', { style: styles.refreshIcon }, '↻'))
          ),
          loading ? 
            React.createElement('p', { style: styles.placeholderText }, 'Loading...') :
            dishes.length === 0 ?
              React.createElement('p', { style: styles.placeholderText }, `No ${foodType} items available`) :
              React.createElement('div', { style: styles.dishesGrid },
                dishes.map(dish => 
                  React.createElement('div', { 
                    key: dish.id, 
                    style: styles.dishCard,
                    onClick: () => handleDishClick(dish)
                  },
                    dish.image && React.createElement('img', { 
                      src: dish.image, 
                      style: styles.dishImage, 
                      alt: dish.name 
                    }),
                    React.createElement('div', { style: styles.dishInfo },
                      React.createElement('h3', { style: styles.dishName }, dish.name),
                      React.createElement('div', { style: styles.dishProvider },
                        React.createElement('span', { style: styles.dishProviderText }, `By: ${dish.providerName}`)
                      ),
                      React.createElement('p', { style: styles.dishAddress }, dish.address),
                      dish.price && React.createElement('p', { style: styles.dishPrice }, `₹${dish.price.toFixed(2)}`)
                    )
                  )
                )
              )
        );
      case 'Cart':
        const total = cart.reduce((sum, item) => sum + (item.price || 0), 0);
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('h2', { style: styles.sectionTitle }, 'Your Cart'),
          cart.length === 0 ?
            React.createElement('p', { style: styles.placeholderText }, 'Your cart is empty') :
            React.createElement(React.Fragment, null,
              React.createElement('div', { style: styles.dishesGrid },
                cart.map((item, index) => 
                  React.createElement('div', { key: index, style: styles.cartItem },
                    item.image && React.createElement('img', {
                      src: item.image,
                      style: styles.cartItemImage,
                      alt: item.name
                    }),
                    React.createElement('div', { style: styles.cartItemInfo },
                      React.createElement('h3', { style: styles.cartItemName }, item.name),
                      React.createElement('p', { style: styles.dishAddress }, item.address),
                      React.createElement('p', { style: styles.cartItemPrice }, `₹${item.price?.toFixed(2) || '0.00'}`),
                      React.createElement('button', {
                        style: { ...styles.deleteButton, marginTop: '8px', width: 'auto' },
                        onClick: () => handleRemoveFromCart(item.id)
                      }, 'Remove')
                    )
                  )
                )
              ),
              React.createElement('div', { style: styles.cartTotal },
                React.createElement('div', { style: styles.cartTotalText },
                  React.createElement('span', null, 'Total:'),
                  React.createElement('span', null, `₹${total.toFixed(2)}`)
                ),
                React.createElement('button', {
                  style: { ...styles.primaryButton, width: '100%', marginTop: '16px' },
                  onClick: handleCheckout
                }, 'Checkout')
              )
            )
        );
      case 'Map':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('h2', { style: styles.sectionTitle }, 'Map View'),
          React.createElement('p', { style: styles.placeholderText }, 'Map will be displayed here')
        );
      case 'History':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('h2', { style: styles.sectionTitle }, 'Order History'),
          React.createElement('p', { style: styles.placeholderText }, 'No previous orders')
        );
      case 'Profile':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('h2', { style: styles.sectionTitle }, 'Profile'),
          React.createElement('div', { style: styles.profileInfo },
            React.createElement('div', { style: styles.profileAvatar },
              (userData?.name || userData?.email || 'U').charAt(0).toUpperCase()
            ),
            React.createElement('p', { style: styles.profileName }, userData?.name || 'User'),
            React.createElement('p', { style: styles.profileEmail }, userData?.email || ''),
            React.createElement('button', {
              style: styles.logoutButton,
              onClick: handleLogout
            }, 'Logout')
          )
        );
      default:
        return null;
    }
  };

  // If showing order success, render full page
  if (showOrderSuccess) {
    return renderContent();
  }

  return React.createElement('div', { style: styles.buyerHomeContainer },
    // Top Toggle (only on Home tab and not viewing dish)
    activeTab === 'Home' && !selectedDish && React.createElement('div', { style: styles.toggleContainer },
      React.createElement('button', {
        style: { ...styles.toggleButton, ...(foodType === 'Veg' ? styles.toggleButtonActive : {}) },
        onClick: () => setFoodType('Veg')
      }, 'Veg'),
      React.createElement('button', {
        style: { ...styles.toggleButton, ...(foodType === 'Non-Veg' ? styles.toggleButtonActive : {}) },
        onClick: () => setFoodType('Non-Veg')
      }, 'Non-Veg')
    ),
    
    // Content Area
    React.createElement('div', { style: styles.contentArea },
      renderContent()
    ),
    
    // Bottom Navigation
    React.createElement('div', { style: styles.bottomNav },
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => {
          setSelectedDish(null);
          setActiveTab('Home');
        }
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Home' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'H'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Home' ? { color: '#FFC107' } : {})
          } 
        }, 'Home')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => {
          setSelectedDish(null);
          setActiveTab('Cart');
        }
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Cart' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'C'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Cart' ? { color: '#FFC107' } : {})
          } 
        }, 'Cart')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => {
          setSelectedDish(null);
          setActiveTab('Map');
        }
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Map' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'M'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Map' ? { color: '#FFC107' } : {})
          } 
        }, 'Map')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => {
          setSelectedDish(null);
          setActiveTab('History');
        }
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'History' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'H'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'History' ? { color: '#FFC107' } : {})
          } 
        }, 'History')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => {
          setSelectedDish(null);
          setActiveTab('Profile');
        }
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Profile' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'P'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Profile' ? { color: '#FFC107' } : {})
          } 
        }, 'Profile')
      )
    )
  );
}

// Provider Home Screen
function ProviderHomeScreen({ userData, onLogout }) {
  const [activeTab, setActiveTab] = useState('Home');
  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'Home') {
      fetchMyDishes();
    }
    if (activeTab === 'My Orders') {
      fetchOrders();
    }
  }, [activeTab]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const ordersSnapshot = await db.collection('orders')
        .where('providerId', '==', userData.uid)
        .get();
      
      const ordersList = [];
      ordersSnapshot.forEach(doc => {
        ordersList.push({ id: doc.id, ...doc.data() });
      });
      
      // Sort by createdAt in descending order
      ordersList.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      
      setOrders(ordersList);
    } catch (error) {
      console.error('Error fetching orders:', error);
      alert('Error loading orders. Please check Firestore permissions.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyDishes = async () => {
    setLoading(true);
    try {
      // Fetch only dishes created by this provider
      const dishesSnapshot = await db.collection('dishes')
        .where('providerId', '==', userData.uid)
        .get();
      
      // Also fetch orders to filter out ordered dishes
      // Fetch orders for this provider and filter in JavaScript
      const ordersSnapshot = await db.collection('orders')
        .where('providerId', '==', userData.uid)
        .get();
      
      const orderedDishIds = new Set();
      ordersSnapshot.forEach(doc => {
        const order = doc.data();
        // Only consider pending or confirmed orders
        if (order.dishId && (order.status === 'pending' || order.status === 'confirmed')) {
          orderedDishIds.add(order.dishId);
        }
      });
      
      const dishesList = [];
      dishesSnapshot.forEach(doc => {
        const dish = { id: doc.id, ...doc.data() };
        // Only include dishes that are not ordered
        if (!orderedDishIds.has(dish.id)) {
          dishesList.push(dish);
        }
      });
      
      // Sort by createdAt in JavaScript
      dishesList.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA; // Descending order
      });
      
      setDishes(dishesList);
    } catch (error) {
      console.error('Error fetching dishes:', error);
      alert('Error loading dishes. Please check Firestore permissions.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDish = async (dishId) => {
    if (confirm('Are you sure you want to delete this dish?')) {
      try {
        await db.collection('dishes').doc(dishId).delete();
        alert('Dish deleted successfully!');
        // Refresh the dishes list
        fetchMyDishes();
      } catch (error) {
        console.error('Error deleting dish:', error);
        alert('Failed to delete dish. Please try again.');
      }
    }
  };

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

  const renderContent = () => {
    switch (activeTab) {
      case 'Home':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('div', { style: styles.titleRow },
            React.createElement('h2', { style: styles.sectionTitle }, 'My Dishes'),
            React.createElement('button', {
              style: styles.refreshButton,
              onClick: fetchMyDishes,
              disabled: loading,
              title: 'Refresh'
            }, React.createElement('span', { style: styles.refreshIcon }, '↻'))
          ),
          loading ? 
            React.createElement('p', { style: styles.placeholderText }, 'Loading...') :
            dishes.length === 0 ?
              React.createElement('p', { style: styles.placeholderText }, 'No dishes uploaded yet. Go to Upload Item to add your first dish!') :
              React.createElement('div', { style: styles.dishesGrid },
                dishes.map(dish => 
                  React.createElement('div', { key: dish.id, style: styles.dishCard },
                    dish.image && React.createElement('img', { 
                      src: dish.image, 
                      style: styles.dishImage, 
                      alt: dish.name 
                    }),
                    React.createElement('div', { style: styles.dishInfo },
                      React.createElement('div', { style: styles.dishHeader },
                        React.createElement('h3', { style: styles.dishName }, dish.name),
                        React.createElement('button', {
                          style: styles.deleteButton,
                          onClick: (e) => {
                            e.stopPropagation();
                            handleDeleteDish(dish.id);
                          },
                          onMouseEnter: (e) => { e.target.style.backgroundColor = '#D32F2F'; },
                          onMouseLeave: (e) => { e.target.style.backgroundColor = '#F44336'; }
                        }, 'Delete')
                      ),
                      React.createElement('div', { style: styles.dishProvider },
                        React.createElement('span', { style: styles.dishProviderText }, `By: ${dish.providerName || userData.name}`)
                      ),
                      React.createElement('p', { style: styles.dishAddress }, dish.address),
                      dish.price && React.createElement('p', { style: styles.dishPrice }, `₹${dish.price.toFixed(2)}`)
                    )
                  )
                )
              )
        );
      case 'My Orders':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('div', { style: styles.titleRow },
            React.createElement('h2', { style: styles.sectionTitle }, 'My Orders'),
            React.createElement('button', {
              style: styles.refreshButton,
              onClick: fetchOrders,
              disabled: loading,
              title: 'Refresh'
            }, React.createElement('span', { style: styles.refreshIcon }, '↻'))
          ),
          loading ? 
            React.createElement('p', { style: styles.placeholderText }, 'Loading...') :
            orders.length === 0 ?
              React.createElement('p', { style: styles.placeholderText }, 'No orders yet') :
              React.createElement('div', { style: styles.dishesGrid },
                orders.map(order => 
                  React.createElement('div', { key: order.id, style: styles.dishCard },
                    order.dishImage && React.createElement('img', {
                      src: order.dishImage,
                      style: styles.dishImage,
                      alt: order.dishName
                    }),
                    React.createElement('div', { style: styles.dishInfo },
                      React.createElement('h3', { style: styles.dishName }, order.dishName),
                      React.createElement('div', { style: styles.dishProvider },
                        React.createElement('span', { style: styles.dishProviderText }, `Buyer: ${order.buyerName}`)
                      ),
                      React.createElement('p', { style: styles.dishAddress }, order.address),
                      React.createElement('p', { style: styles.dishPrice }, `₹${order.dishPrice?.toFixed(2) || '0.00'}`),
                      React.createElement('div', { style: { ...styles.dishTypeBadge, backgroundColor: order.status === 'pending' ? '#FFF3E0' : '#E8F5E9', color: order.status === 'pending' ? '#F57C00' : '#2E7D32' } },
                        order.status || 'pending'
                      )
                    )
                  )
                )
              )
        );
      case 'Upload Item':
        return React.createElement(UploadDishForm, { 
          userData: userData,
          onUploadSuccess: () => {
            // Refresh dishes list after successful upload
            fetchMyDishes();
          }
        });
      case 'History':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('h2', { style: styles.sectionTitle }, 'Order History'),
          React.createElement('p', { style: styles.placeholderText }, 'No order history')
        );
      case 'Profile':
        return React.createElement('div', { style: styles.homeContent },
          React.createElement('h2', { style: styles.sectionTitle }, 'Profile'),
          React.createElement('div', { style: styles.profileInfo },
            React.createElement('div', { style: styles.profileAvatar },
              (userData?.name || userData?.email || 'U').charAt(0).toUpperCase()
            ),
            React.createElement('p', { style: styles.profileName }, userData?.name || 'User'),
            React.createElement('p', { style: styles.profileEmail }, userData?.email || ''),
            React.createElement('button', {
              style: styles.logoutButton,
              onClick: handleLogout
            }, 'Logout')
          )
        );
      default:
        return null;
    }
  };

  return React.createElement('div', { style: styles.buyerHomeContainer },
    // Content Area
    React.createElement('div', { style: styles.contentArea },
      renderContent()
    ),
    
    // Bottom Navigation
    React.createElement('div', { style: styles.bottomNav },
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => setActiveTab('Home')
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Home' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'H'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Home' ? { color: '#FFC107' } : {})
          } 
        }, 'Home')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => setActiveTab('My Orders')
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'My Orders' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'O'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'My Orders' ? { color: '#FFC107' } : {})
          } 
        }, 'Orders')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => setActiveTab('Upload Item')
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Upload Item' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'U'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Upload Item' ? { color: '#FFC107' } : {})
          } 
        }, 'Upload')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => setActiveTab('History')
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'History' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'H'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'History' ? { color: '#FFC107' } : {})
          } 
        }, 'History')
      ),
      React.createElement('button', {
        style: styles.navButton,
        onClick: () => setActiveTab('Profile')
      },
        React.createElement('div', { 
          style: { 
            ...styles.navIcon, 
            ...(activeTab === 'Profile' ? { backgroundColor: '#FFF9C4', color: '#FFC107' } : {})
          } 
        }, 'P'),
        React.createElement('div', { 
          style: { 
            ...styles.navLabel, 
            ...(activeTab === 'Profile' ? { color: '#FFC107' } : {})
          } 
        }, 'Profile')
      )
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
      React.createElement('div', { style: styles.loadingContainer },
        React.createElement('div', { style: styles.loader }),
        React.createElement('p', { style: styles.loadingText }, 'Loading...')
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
    if (userData?.userType === 'Buyer') {
      return React.createElement(BuyerHomeScreen, {
        userData: userData,
        onLogout: () => {
          setUserData(null);
          setCurrentScreen('welcome');
        }
      });
    } else if (userData?.userType === 'Provider') {
      return React.createElement(ProviderHomeScreen, {
        userData: userData,
        onLogout: () => {
          setUserData(null);
          setCurrentScreen('welcome');
        }
      });
    } else {
      // Fallback for any other case
      return React.createElement('div', { style: styles.container },
        React.createElement('p', null, 'Invalid user type. Please contact support.')
      );
    }
  }
}

// Styles - Professional Yellow Theme
const styles = {
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    width: '100%',
    height: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    boxSizing: 'border-box',
    overflow: 'auto',
  },
  welcomeWrapper: {
    width: '100%',
    maxWidth: '420px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    animation: 'fadeIn 0.5s ease-in',
  },
  title: {
    fontSize: '36px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '8px',
    textAlign: 'center',
    letterSpacing: '-0.3px',
  },
  subtitle: {
    fontSize: '15px',
    color: '#666',
    marginBottom: '48px',
    textAlign: 'center',
    fontWeight: '400',
  },
  buttonContainer: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  button: {
    backgroundColor: '#FFFFFF',
    padding: '20px 24px',
    borderRadius: '12px',
    width: '100%',
    border: '1px solid #E0E0E0',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    textAlign: 'left',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.2s ease',
  },
  buttonContent: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    flex: 1,
  },
  buyerButton: {
    borderLeft: '3px solid #FFC107',
  },
  providerButton: {
    borderLeft: '3px solid #FFC107',
  },
  buttonText: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: '4px',
  },
  buttonSubtext: {
    fontSize: '13px',
    color: '#666',
    fontWeight: '400',
  },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    padding: '32px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
    border: '1px solid #E0E0E0',
  },
  authHeader: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  authTitle: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '8px',
  },
  authSubtitle: {
    fontSize: '14px',
    color: '#666',
    fontWeight: '400',
  },
  formContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '4px',
  },
  input: {
    backgroundColor: '#FAFAFA',
    padding: '16px 18px',
    borderRadius: '12px',
    fontSize: '16px',
    border: '2px solid #E0E0E0',
    width: '100%',
    boxSizing: 'border-box',
    transition: 'all 0.3s ease',
    outline: 'none',
  },
  inputFocus: {
    border: '2px solid #FFC107',
    backgroundColor: '#FFFDE7',
  },
  primaryButton: {
    marginTop: '8px',
    padding: '16px',
    borderRadius: '10px',
    backgroundColor: '#FFC107',
    color: '#1A1A1A',
    fontSize: '16px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(255, 193, 7, 0.2)',
    transition: 'all 0.2s ease',
    width: '100%',
  },
  buttonDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
    transform: 'none !important',
  },
  switchButton: {
    marginTop: '8px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#666',
    fontSize: '15px',
    cursor: 'pointer',
    padding: '12px',
    textAlign: 'center',
  },
  switchLink: {
    color: '#FFC107',
    fontWeight: '600',
    textDecoration: 'underline',
  },
  comingSoonWrapper: {
    width: '100%',
    maxWidth: '500px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  userBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    border: '1px solid #E0E0E0',
  },
  userAvatar: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: '#FFC107',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
    fontWeight: '600',
    color: '#1A1A1A',
    flexShrink: 0,
  },
  userInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: '4px',
  },
  nameText: {
    fontSize: '15px',
    color: '#666',
    marginBottom: '8px',
  },
  userTypeBadge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '12px',
    backgroundColor: '#FFF9C4',
    color: '#F57C00',
    fontSize: '12px',
    fontWeight: '500',
  },
  comingSoonContainer: {
    backgroundColor: '#FFFFFF',
    padding: '40px 32px',
    borderRadius: '16px',
    textAlign: 'center',
    boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
    border: '1px solid #E0E0E0',
  },
  comingSoonTitle: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '12px',
  },
  comingSoonText: {
    fontSize: '15px',
    color: '#666',
    lineHeight: '24px',
    fontWeight: '400',
  },
  progressBar: {
    marginTop: '32px',
    height: '4px',
    backgroundColor: '#E0E0E0',
    borderRadius: '2px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    width: '65%',
    backgroundColor: '#FFC107',
    borderRadius: '2px',
  },
  logoutButton: {
    marginTop: '8px',
    padding: '14px 24px',
    borderRadius: '10px',
    backgroundColor: '#F44336',
    color: '#FFFFFF',
    fontSize: '15px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(244, 67, 54, 0.15)',
    transition: 'all 0.2s ease',
    width: '100%',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
  },
  loader: {
    width: '40px',
    height: '40px',
    border: '3px solid #E0E0E0',
    borderTop: '3px solid #FFC107',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    fontSize: '18px',
    color: '#666',
    fontWeight: '500',
  },
  // Buyer Home Screen Styles
  buyerHomeContainer: {
    width: '100%',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#FAFAFA',
    overflow: 'hidden',
  },
  toggleContainer: {
    display: 'flex',
    backgroundColor: '#FFFFFF',
    padding: '12px 16px',
    borderBottom: '1px solid #E0E0E0',
    gap: '8px',
  },
  toggleButton: {
    flex: 1,
    padding: '10px 16px',
    borderRadius: '8px',
    border: '1px solid #E0E0E0',
    backgroundColor: '#FFFFFF',
    color: '#666',
    fontSize: '15px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  toggleButtonActive: {
    backgroundColor: '#FFC107',
    color: '#1A1A1A',
    border: '1px solid #FFC107',
    fontWeight: '600',
  },
  contentArea: {
    flex: 1,
    overflow: 'auto',
    padding: '20px',
    paddingBottom: '80px',
  },
  homeContent: {
    width: '100%',
    maxWidth: '600px',
    margin: '0 auto',
  },
  sectionTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '20px',
    flex: 1,
  },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  refreshButton: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#FFC107',
    color: '#1A1A1A',
    fontSize: '20px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  refreshIcon: {
    display: 'inline-block',
    fontSize: '20px',
    lineHeight: '1',
  },
  placeholderText: {
    fontSize: '15px',
    color: '#666',
    textAlign: 'center',
    padding: '40px 20px',
  },
  profileInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '20px',
  },
  profileAvatar: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    backgroundColor: '#FFC107',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '32px',
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: '16px',
  },
  profileName: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: '8px',
  },
  profileEmail: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '24px',
  },
  bottomNav: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    display: 'flex',
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid #E0E0E0',
    padding: '8px 0',
    boxShadow: '0 -2px 8px rgba(0,0,0,0.05)',
    zIndex: 1000,
  },
  navButton: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px 4px',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  navIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#F5F5F5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: '600',
    color: '#666',
    marginBottom: '4px',
    transition: 'all 0.2s ease',
  },
  navLabel: {
    fontSize: '11px',
    fontWeight: '500',
    color: '#666',
    transition: 'all 0.2s ease',
  },
  // Upload Form Styles
  uploadForm: {
    width: '100%',
    maxWidth: '600px',
    margin: '0 auto',
    padding: '20px 0',
  },
  formGroup: {
    marginBottom: '20px',
  },
  imageUploadSection: {
    marginBottom: '24px',
  },
  imageLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '8px',
    display: 'block',
  },
  imagePreviewContainer: {
    position: 'relative',
    width: '100%',
    marginBottom: '12px',
  },
  imagePreview: {
    width: '100%',
    maxHeight: '300px',
    objectFit: 'cover',
    borderRadius: '12px',
    border: '1px solid #E0E0E0',
  },
  imagePlaceholder: {
    width: '100%',
    height: '200px',
    backgroundColor: '#F5F5F5',
    borderRadius: '12px',
    border: '2px dashed #E0E0E0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    color: '#999',
    fontSize: '14px',
  },
  cameraButton: {
    width: '100%',
    padding: '12px',
    borderRadius: '10px',
    backgroundColor: '#FFC107',
    color: '#1A1A1A',
    fontSize: '15px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    marginTop: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
  },
  buttonIcon: {
    fontSize: '18px',
  },
  checkboxGroup: {
    display: 'flex',
    gap: '20px',
    marginTop: '8px',
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    cursor: 'pointer',
    fontSize: '15px',
  },
  radioInput: {
    marginRight: '8px',
    width: '18px',
    height: '18px',
    cursor: 'pointer',
  },
  checkboxText: {
    color: '#333',
    fontSize: '15px',
  },
  textarea: {
    backgroundColor: '#FAFAFA',
    padding: '16px 18px',
    borderRadius: '12px',
    fontSize: '16px',
    border: '2px solid #E0E0E0',
    width: '100%',
    boxSizing: 'border-box',
    transition: 'all 0.3s ease',
    outline: 'none',
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  // Dish Display Styles
  dishesGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginTop: '20px',
  },
  dishCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    border: '1px solid #E0E0E0',
    transition: 'all 0.2s ease',
    display: 'flex',
    flexDirection: 'row',
    cursor: 'pointer',
  },
  dishImage: {
    width: '120px',
    height: '120px',
    objectFit: 'cover',
    flexShrink: 0,
    backgroundColor: '#E0E0E0',
    display: 'block',
  },
  dishInfo: {
    padding: '16px',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  dishName: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '6px',
  },
  dishDescription: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '6px',
    lineHeight: '20px',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  dishAddress: {
    fontSize: '13px',
    color: '#999',
    marginBottom: '6px',
  },
  dishProvider: {
    marginTop: 'auto',
  },
  dishProviderText: {
    fontSize: '12px',
    color: '#666',
    fontWeight: '500',
  },
  dishHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '8px',
  },
  deleteButton: {
    padding: '6px 12px',
    borderRadius: '6px',
    backgroundColor: '#F44336',
    color: '#FFFFFF',
    fontSize: '12px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    flexShrink: 0,
  },
  dishTypeBadge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '12px',
    backgroundColor: '#E8F5E9',
    color: '#2E7D32',
    fontSize: '12px',
    fontWeight: '500',
    marginBottom: '8px',
  },
  priceInputContainer: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    border: '2px solid #E0E0E0',
    borderRadius: '12px',
    padding: '0 18px',
    transition: 'all 0.3s ease',
  },
  currencySymbol: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#666',
    marginRight: '8px',
  },
  priceInput: {
    flex: 1,
    padding: '16px 0',
    fontSize: '16px',
    border: 'none',
    backgroundColor: 'transparent',
    outline: 'none',
  },
  dishPrice: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#FFC107',
    marginBottom: '6px',
  },
  // Dish Detail Page Styles
  dishDetailPageContainer: {
    minHeight: '100vh',
    backgroundColor: '#FAFAFA',
    display: 'flex',
    flexDirection: 'column',
  },
  dishDetailHeader: {
    padding: '16px 20px',
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E0E0E0',
    display: 'flex',
    alignItems: 'center',
  },
  backButtonHeader: {
    padding: '10px 16px',
    borderRadius: '8px',
    backgroundColor: '#F5F5F5',
    color: '#1A1A1A',
    fontSize: '16px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  dishDetailImage: {
    width: '100%',
    height: '350px',
    objectFit: 'cover',
    backgroundColor: '#E0E0E0',
    display: 'block',
  },
  dishDetailContent: {
    flex: 1,
    padding: '20px',
    maxWidth: '600px',
    margin: '0 auto',
    width: '100%',
    boxSizing: 'border-box',
  },
  dishDetailInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
    marginBottom: '20px',
  },
  dishDetailName: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '16px',
    lineHeight: '1.2',
  },
  dishDetailPriceRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '20px',
    gap: '12px',
  },
  dishDetailPrice: {
    fontSize: '32px',
    fontWeight: '700',
    color: '#FFC107',
  },
  dishDetailDescription: {
    fontSize: '16px',
    color: '#666',
    lineHeight: '26px',
    marginBottom: '24px',
  },
  dishDetailMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    paddingTop: '20px',
    borderTop: '1px solid #E0E0E0',
  },
  dishDetailMetaItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  metaLabel: {
    fontSize: '12px',
    color: '#999',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  metaValue: {
    fontSize: '15px',
    color: '#333',
    fontWeight: '500',
  },
  dishDetailActions: {
    display: 'flex',
    gap: '12px',
    position: 'sticky',
    bottom: '0',
    backgroundColor: '#FAFAFA',
    paddingTop: '20px',
    paddingBottom: '20px',
  },
  secondaryButton: {
    flex: 1,
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: '#FFFFFF',
    color: '#1A1A1A',
    fontSize: '16px',
    fontWeight: '600',
    border: '2px solid #E0E0E0',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  // Cart Styles
  cartItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    display: 'flex',
    gap: '16px',
  },
  cartItemImage: {
    width: '80px',
    height: '80px',
    objectFit: 'cover',
    borderRadius: '8px',
    flexShrink: 0,
    backgroundColor: '#E0E0E0',
    display: 'block',
  },
  cartItemInfo: {
    flex: 1,
  },
  cartItemName: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: '4px',
  },
  cartItemPrice: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#FFC107',
    marginTop: '8px',
  },
  cartTotal: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    padding: '20px',
    marginTop: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  cartTotalText: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#1A1A1A',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // Order Success Page
  orderSuccessContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  orderSuccessIcon: {
    fontSize: '64px',
    marginBottom: '20px',
  },
  orderSuccessTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: '12px',
  },
  orderSuccessText: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '30px',
  },
  backButton: {
    padding: '14px 28px',
    borderRadius: '12px',
    backgroundColor: '#FFC107',
    color: '#1A1A1A',
    fontSize: '16px',
    fontWeight: '600',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
};

// Add CSS animations
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  input:focus {
    border: 2px solid #FFC107 !important;
    backgroundColor: #FFFDE7 !important;
    boxShadow: 0 0 0 3px rgba(255, 193, 7, 0.1) !important;
  }
  textarea:focus {
    border: 2px solid #FFC107 !important;
    backgroundColor: #FFFDE7 !important;
    boxShadow: 0 0 0 3px rgba(255, 193, 7, 0.1) !important;
  }
  @media (max-width: 600px) {
    [style*="dishesGrid"] {
      gridTemplateColumns: 1fr !important;
    }
  }
  button[style*="deleteButton"]:hover {
    backgroundColor: #D32F2F !important;
    transform: scale(1.05);
  }
  button[style*="refreshButton"]:hover:not(:disabled) {
    backgroundColor: #FFD54F !important;
    transform: rotate(180deg);
  }
  button[style*="refreshButton"]:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  [style*="dishCard"]:hover {
    transform: translateY(-2px) !important;
    boxShadow: 0 4px 12px rgba(0,0,0,0.12) !important;
  }
  [style*="secondaryButton"]:hover {
    backgroundColor: #F5F5F5 !important;
    borderColor: #BDBDBD !important;
  }
  [style*="backButton"]:hover {
    backgroundColor: #FFD54F !important;
    transform: translateY(-1px) !important;
  }
  [style*="priceInputContainer"]:focus-within {
    border: 2px solid #FFC107 !important;
    backgroundColor: #FFFDE7 !important;
    boxShadow: 0 0 0 3px rgba(255, 193, 7, 0.1) !important;
  }
  [style*="primaryButton"] {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 8px !important;
  }
`;
document.head.appendChild(styleSheet);

// Render the app
ReactDOM.render(React.createElement(App), document.getElementById('root'));

