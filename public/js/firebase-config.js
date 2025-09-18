// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAtHNy_rnMXlir7KsyNyl4hxGcI3iWai8k",
  authDomain: "proctorvision-e70d7.firebaseapp.com",
  projectId: "proctorvision-e70d7",
  storageBucket: "proctorvision-e70d7.firebasestorage.app",
  messagingSenderId: "346119202332",
  appId: "1:346119202332:web:a9d40320eed677f13ce1d9",
  measurementId: "G-2FL070DXFS"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
const functions = firebase.functions();

// Enable offline persistence for Firestore
db.enablePersistence()
    .catch((err) => {
        if (err.code === 'failed-precondition') {
            console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
        } else if (err.code === 'unimplemented') {
            console.warn('The current browser does not support all of the features required to enable persistence');
        }
    });

// Configure Auth settings
auth.useDeviceLanguage();

// Export for use in other files
window.firebaseServices = {
    auth,
    db,
    storage,
    functions,
    config: firebaseConfig
};

console.log('Firebase initialized successfully');