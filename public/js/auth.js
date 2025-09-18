// Authentication Manager Class
class AuthManager {
    constructor(app) {
        this.app = app;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Login form
        document.getElementById('loginForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.signInWithEmail();
        });

        // Google Sign In
        document.getElementById('googleSignIn')?.addEventListener('click', () => {
            this.signInWithGoogle();
        });

        // Logout
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            this.signOut();
        });

        // Request notification permission
        this.requestNotificationPermission();
    }

    setupAuthStateListener() {
        if (!window.firebaseServices?.auth) {
            console.error('Firebase Auth not available');
            this.showDemoMode();
            return;
        }

        window.firebaseServices.auth.onAuthStateChanged(async (user) => {
            if (user) {
                this.app.currentUser = user;
                await this.app.showMainApp();
                console.log('User signed in:', user.email);
            } else {
                this.showLoginScreen();
                console.log('User signed out');
            }
        });
    }

    showLoginScreen() {
        document.getElementById('loginScreen').classList.remove('hidden');
        document.getElementById('mainApp').classList.add('hidden');
    }

    showDemoMode() {
        // Demo mode for when Firebase isn't configured
        console.warn('Running in demo mode - Firebase not configured');
        
        // Override login form for demo
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                
                // Demo credentials
                if (email === 'demo@proctorvision.com' && password === 'demo123') {
                    // Create demo user object
                    this.app.currentUser = {
                        uid: 'demo-user-123',
                        email: email,
                        displayName: 'Demo User',
                        photoURL: null
                    };
                    
                    await this.app.showMainApp();
                } else {
                    this.app.showToast('Invalid credentials. Use demo@proctorvision.com / demo123', 'error');
                }
            });
        }
        
        this.showLoginScreen();
    }

    async signInWithEmail() {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const loginBtn = document.querySelector('.login-btn');
        const btnText = loginBtn.querySelector('.btn-text');
        const loading = loginBtn.querySelector('.loading-spinner');

        if (!email || !password) {
            this.app.showToast('Please enter both email and password', 'warning');
            return;
        }

        try {
            btnText.classList.add('hidden');
            loading.classList.remove('hidden');
            loginBtn.disabled = true;

            if (window.firebaseServices?.auth) {
                await window.firebaseServices.auth.signInWithEmailAndPassword(email, password);
            } else {
                // Demo mode fallback
                if (email === 'demo@proctorvision.com' && password === 'demo123') {
                    this.app.currentUser = {
                        uid: 'demo-user-123',
                        email: email,
                        displayName: 'Demo User',
                        photoURL: null
                    };
                    await this.app.showMainApp();
                } else {
                    throw new Error('Invalid credentials');
                }
            }
            
        } catch (error) {
            console.error('Login error:', error);
            let errorMessage = 'Login failed. Please try again.';
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email address.';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'Incorrect password. Please try again.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Please enter a valid email address.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage = 'Too many failed attempts. Please try again later.';
                    break;
                case 'auth/network-request-failed':
                    errorMessage = 'Network error. Please check your connection.';
                    break;
            }
            
            this.app.showToast(errorMessage, 'error');
            
        } finally {
            btnText.classList.remove('hidden');
            loading.classList.add('hidden');
            loginBtn.disabled = false;
        }
    }

    async signInWithGoogle() {
        if (!window.firebaseServices?.auth) {
            this.app.showToast('Google sign-in not available in demo mode', 'warning');
            return;
        }

        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            provider.addScope('email');
            provider.addScope('profile');
            
            const result = await window.firebaseServices.auth.signInWithPopup(provider);
            console.log('Google sign-in successful:', result.user.email);
            
        } catch (error) {
            console.error('Google sign-in error:', error);
            let errorMessage = 'Google sign-in failed. Please try again.';
            
            switch (error.code) {
                case 'auth/popup-closed-by-user':
                    errorMessage = 'Sign-in was cancelled.';
                    break;
                case 'auth/popup-blocked':
                    errorMessage = 'Popup was blocked. Please allow popups and try again.';
                    break;
                case 'auth/network-request-failed':
                    errorMessage = 'Network error. Please check your connection.';
                    break;
            }
            
            this.app.showToast(errorMessage, 'error');
        }
    }

    async signOut() {
        try {
            // End current session
            await this.app.endSession();
            
            if (window.firebaseServices?.auth) {
                await window.firebaseServices.auth.signOut();
            } else {
                // Demo mode
                this.app.currentUser = null;
                this.showLoginScreen();
            }
            
            // Clear sensitive data
            this.clearSessionData();
            
            this.app.showToast('Signed out successfully', 'success');
            console.log('User signed out successfully');
            
        } catch (error) {
            console.error('Sign out error:', error);
            this.app.showToast('Error signing out', 'error');
        }
    }

    clearSessionData() {
        // Clear session-specific data
        this.app.sessionId = null;
        this.app.sessionStartTime = null;
        this.app.events = [];
        this.app.stats = {
            focusLosses: 0,
            violations: 0,
            integrityScore: 100
        };
        
        // Clear video stream
        const video = document.getElementById('videoElement');
        if (video && video.srcObject) {
            video.srcObject.getTracks().forEach(track => track.stop());
            video.srcObject = null;
        }
        
        // Clear intervals
        if (this.app.detectionInterval) {
            clearInterval(this.app.detectionInterval);
            this.app.detectionInterval = null;
        }
        
        // Reset UI
        this.resetUI();
    }

    resetUI() {
        // Reset status badges
        this.app.updateStatus('systemStatus', 'inactive', 'System Inactive');
        this.app.updateStatus('cameraStatus', 'inactive', 'Camera Offline');
        this.app.updateStatus('detectionStatus', 'inactive', 'Detection Stopped');
        
        // Reset stats display
        document.getElementById('sessionDuration').textContent = '00:00';
        document.getElementById('focusLossCount').textContent = '0';
        document.getElementById('violationCount').textContent = '0';
        document.getElementById('integrityScore').textContent = '100%';
        
        // Reset score display
        const scoreProgress = document.querySelector('.score-progress');
        const scoreValue = document.querySelector('.score-value');
        if (scoreProgress && scoreValue) {
            scoreProgress.style.setProperty('--score-percentage', '100%');
            scoreValue.textContent = '100';
        }
        
        // Clear event log
        const eventLog = document.getElementById('eventLog');
        if (eventLog) {
            eventLog.innerHTML = '<div class="no-events"><i class="fas fa-clock"></i><p>No events recorded yet</p></div>';
        }
        
        // Reset recording button
        const recordBtn = document.getElementById('recordBtn');
        if (recordBtn) {
            recordBtn.classList.remove('active');
            recordBtn.innerHTML = '<i class="fas fa-record-vinyl"></i>';
        }
    }

    async requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            try {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                    console.log('Notification permission granted');
                } else {
                    console.log('Notification permission denied');
                }
            } catch (error) {
                console.error('Error requesting notification permission:', error);
            }
        }
    }

    // Create new user profile in Firestore
    async createUserProfile(user) {
        if (!window.firebaseServices?.db) return;

        try {
            const userDoc = window.firebaseServices.db.collection('users').doc(user.uid);
            const userSnapshot = await userDoc.get();
            
            if (!userSnapshot.exists) {
                await userDoc.set({
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName || '',
                    photoURL: user.photoURL || '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    lastLoginAt: firebase.firestore.FieldValue.serverTimestamp(),
                    settings: this.app.settings,
                    totalSessions: 0,
                    totalViolations: 0
                });
                
                console.log('New user profile created');
            } else {
                // Update last login
                await userDoc.update({
                    lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        } catch (error) {
            console.error('Error creating/updating user profile:', error);
        }
    }

    // Password reset functionality
    async resetPassword(email) {
        if (!window.firebaseServices?.auth) {
            this.app.showToast('Password reset not available in demo mode', 'warning');
            return;
        }

        try {
            await window.firebaseServices.auth.sendPasswordResetEmail(email);
            this.app.showToast('Password reset email sent. Check your inbox.', 'success');
        } catch (error) {
            console.error('Password reset error:', error);
            let errorMessage = 'Failed to send password reset email.';
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email address.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Please enter a valid email address.';
                    break;
            }
            
            this.app.showToast(errorMessage, 'error');
        }
    }

    // Email verification
    async sendEmailVerification() {
        if (!window.firebaseServices?.auth?.currentUser) return;

        try {
            await window.firebaseServices.auth.currentUser.sendEmailVerification();
            this.app.showToast('Verification email sent. Please check your inbox.', 'success');
        } catch (error) {
            console.error('Email verification error:', error);
            this.app.showToast('Failed to send verification email.', 'error');
        }
    }

    // Check if user email is verified
    isEmailVerified() {
        return window.firebaseServices?.auth?.currentUser?.emailVerified || false;
    }

    // Update user profile
    async updateProfile(displayName, photoURL) {
        if (!window.firebaseServices?.auth?.currentUser) return;

        try {
            await window.firebaseServices.auth.currentUser.updateProfile({
                displayName: displayName,
                photoURL: photoURL
            });
            
            // Update Firestore profile
            if (window.firebaseServices.db) {
                await window.firebaseServices.db
                    .collection('users')
                    .doc(window.firebaseServices.auth.currentUser.uid)
                    .update({
                        displayName: displayName,
                        photoURL: photoURL,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
            }
            
            this.app.showToast('Profile updated successfully', 'success');
            
        } catch (error) {
            console.error('Profile update error:', error);
            this.app.showToast('Failed to update profile', 'error');
        }
    }
}