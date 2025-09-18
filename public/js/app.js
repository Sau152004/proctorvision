// Main Application Class
class ProctorVisionApp {
    constructor() {
        this.currentUser = null;
        this.sessionId = null;
        this.sessionStartTime = null;
        this.events = [];
        this.stats = {
            focusLosses: 0,
            violations: 0,
            integrityScore: 100
        };
        this.isRecording = false;
        this.detectionInterval = null;
        this.sessionDoc = null;
        this.reportsManager = null;
        this.authManager = null;
        this.detectionManager = null;
        this.settings = {
            detectionSensitivity: 'medium',
            focusThreshold: 5,
            noFaceThreshold: 10,
            enableAudio: true,
            enableNotifications: true
        };
        
        this.init();
    }

    async init() {
        try {
            // Show loading screen
            this.showLoadingScreen();
            
            // Initialize managers
            this.authManager = new AuthManager(this);
            this.reportsManager = new ReportsManager(this);
            this.detectionManager = new DetectionManager(this);
            
            // Load settings from localStorage
            this.loadSettings();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Initialize Firebase auth state listener
            this.authManager.setupAuthStateListener();
            
            console.log('ProctorVision App initialized successfully');
            
        } catch (error) {
            console.error('Error initializing app:', error);
            this.showToast('Failed to initialize application', 'error');
        }
    }

    showLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        const progressBar = document.getElementById('loadingProgress');
        
        loadingScreen.classList.remove('hidden');
        
        // Simulate loading progress
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += Math.random() * 20;
            if (progress > 100) progress = 100;
            
            progressBar.style.width = progress + '%';
            
            if (progress >= 100) {
                clearInterval(progressInterval);
                setTimeout(() => {
                    loadingScreen.classList.add('hidden');
                }, 500);
            }
        }, 200);
    }

    setupEventListeners() {
        // Video controls
        document.getElementById('recordBtn')?.addEventListener('click', () => {
            this.toggleRecording();
        });

        document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
            this.toggleFullscreen();
        });

        document.getElementById('settingsBtn')?.addEventListener('click', () => {
            this.showSettingsModal();
        });

        document.getElementById('enableCameraBtn')?.addEventListener('click', () => {
            this.setupCamera();
        });

        // Event log controls
        document.getElementById('clearLogBtn')?.addEventListener('click', () => {
            this.clearEventLog();
        });

        document.getElementById('exportLogBtn')?.addEventListener('click', () => {
            this.exportEventLog();
        });

        // Report generation
        document.getElementById('generatePdfBtn')?.addEventListener('click', () => {
            this.reportsManager.generatePDFReport();
        });

        document.getElementById('generateCsvBtn')?.addEventListener('click', () => {
            this.reportsManager.generateCSVReport();
        });

        document.getElementById('saveToCloudBtn')?.addEventListener('click', () => {
            this.reportsManager.saveReportToCloud();
        });

        document.getElementById('shareReportBtn')?.addEventListener('click', () => {
            this.shareReport();
        });

        // Settings modal
        document.getElementById('closeSettingsModal')?.addEventListener('click', () => {
            this.hideSettingsModal();
        });

        document.getElementById('saveSettings')?.addEventListener('click', () => {
            this.saveSettings();
        });

        document.getElementById('resetSettings')?.addEventListener('click', () => {
            this.resetSettings();
        });

        // Modal overlay click to close
        document.querySelector('.modal-overlay')?.addEventListener('click', () => {
            this.hideSettingsModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        // Visibility change detection
        document.addEventListener('visibilitychange', () => {
            this.handleVisibilityChange();
        });

        // Before unload - save session data
        window.addEventListener('beforeunload', () => {
            this.handleBeforeUnload();
        });
    }

    async showMainApp() {
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        
        // Update candidate information
        await this.updateCandidateInfo();
        
        // Create new session
        await this.createSession();
        
        // Setup camera
        await this.setupCamera();
        
        // Start detection
        this.startDetection();
        
        // Start timer
        this.updateTimer();
        
        this.showToast(`Welcome, ${this.getCandidateName()}!`, 'success');
    }

    async updateCandidateInfo() {
        if (!this.currentUser) return;

        const candidateName = this.getCandidateName();
        const candidateEmail = this.currentUser.email;
        const candidateId = this.currentUser.uid.substring(0, 8);

        // Update UI elements
        document.getElementById('userName').textContent = candidateName;
        document.getElementById('candidateName').textContent = candidateName;
        document.getElementById('candidateEmail').textContent = candidateEmail;
        document.getElementById('candidateId').textContent = `ID: ${candidateId}`;
        
        // Update avatars
        const initials = candidateName.split(' ').map(n => n[0]).join('').substring(0, 2);
        document.getElementById('userAvatar').textContent = initials;
        
        const candidateAvatar = document.getElementById('candidateAvatar');
        if (this.currentUser.photoURL) {
            candidateAvatar.innerHTML = `<img src="${this.currentUser.photoURL}" alt="${candidateName}" />`;
        } else {
            candidateAvatar.innerHTML = `<span>${initials}</span>`;
        }
    }

    getCandidateName() {
        if (!this.currentUser) return 'Unknown User';
        
        if (this.currentUser.displayName && this.currentUser.displayName.trim() !== '') {
            return this.currentUser.displayName.trim();
        }
        
        // Extract name from email if no display name
        const emailName = this.currentUser.email.split('@')[0];
        return this.formatEmailName(emailName);
    }

    formatEmailName(emailName) {
        return emailName
            .replace(/[._-]/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    async createSession() {
        try {
            this.sessionId = db.collection('sessions').doc().id;
            this.sessionStartTime = new Date();
            
            this.sessionDoc = db.collection('sessions').doc(this.sessionId);
            await this.sessionDoc.set({
                userId: this.currentUser.uid,
                userEmail: this.currentUser.email,
                userName: this.getCandidateName(),
                userDisplayName: this.currentUser.displayName,
                userPhotoURL: this.currentUser.photoURL,
                startTime: firebase.firestore.FieldValue.serverTimestamp(),
                status: 'active',
                stats: this.stats,
                settings: this.settings,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            await this.logEvent('Session started', 'info', 'fas fa-play');
            this.updateStatus('systemStatus', 'active', 'System Active');
            
        } catch (error) {
            console.error('Error creating session:', error);
            this.showToast('Failed to create session', 'error');
        }
    }

    async setupCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    frameRate: { ideal: 30 }
                },
                audio: this.settings.enableAudio
            });

            const video = document.getElementById('videoElement');
            const placeholder = document.getElementById('videoPlaceholder');
            
            video.srcObject = stream;
            video.style.display = 'block';
            placeholder.style.display = 'none';
            
            this.updateStatus('cameraStatus', 'active', 'Camera Online');
            await this.logEvent('Camera initialized', 'info', 'fas fa-video');
            
        } catch (error) {
            console.error('Camera setup failed:', error);
            this.updateStatus('cameraStatus', 'error', 'Camera Error');
            await this.logEvent('Camera access denied', 'error', 'fas fa-video-slash');
            this.showToast('Camera access is required for proctoring', 'error');
            
            // Show placeholder
            document.getElementById('videoElement').style.display = 'none';
            document.getElementById('videoPlaceholder').style.display = 'flex';
        }
    }

    startDetection() {
        if (this.detectionInterval) {
            clearInterval(this.detectionInterval);
        }

        this.detectionInterval = setInterval(() => {
            this.detectionManager.runDetection();
        }, 2000);
        
        this.updateStatus('detectionStatus', 'active', 'Detection Running');
    }

    async logEvent(message, severity = 'info', icon = 'fas fa-info-circle', timestamp = null) {
        const event = {
            message,
            severity,
            icon,
            timestamp: timestamp || new Date().toLocaleTimeString(),
            fullTimestamp: new Date()
        };

        this.events.unshift(event);
        this.addEventToLog(event);

        // Save to Firestore
        if (this.sessionId && db) {
            try {
                await db.collection('sessions').doc(this.sessionId)
                    .collection('events').add({
                        ...event,
                        timestamp: firebase.firestore.FieldValue.serverTimestamp()
                    });
            } catch (error) {
                console.error('Error saving event to Firestore:', error);
            }
        }

        // Send browser notification for important events
        if (this.settings.enableNotifications && (severity === 'warning' || severity === 'error')) {
            this.sendNotification(message, severity);
        }
    }

    addEventToLog(event) {
        const eventLog = document.getElementById('eventLog');
        const noEvents = eventLog.querySelector('.no-events');
        
        if (noEvents) {
            noEvents.remove();
        }

        const eventElement = document.createElement('div');
        eventElement.className = `event-item ${this.getEventClass(event.severity)}`;
        
        eventElement.innerHTML = `
            <div class="event-icon ${event.severity}">
                <i class="${event.icon}"></i>
            </div>
            <div class="event-details">
                <div class="event-message">${event.message}</div>
                <div class="event-time">${event.timestamp}</div>
            </div>
            <div class="event-actions">
                <button class="event-action-btn" onclick="app.removeEvent(this)" title="Dismiss">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        eventLog.insertBefore(eventElement, eventLog.firstChild);

        // Keep only last 50 events in DOM for performance
        while (eventLog.children.length > 50) {
            eventLog.removeChild(eventLog.lastChild);
        }

        // Animate new event
        eventElement.style.opacity = '0';
        eventElement.style.transform = 'translateX(100%)';
        setTimeout(() => {
            eventElement.style.transition = 'all 0.3s ease';
            eventElement.style.opacity = '1';
            eventElement.style.transform = 'translateX(0)';
        }, 100);
    }

    getEventClass(severity) {
        const classMap = {
            'info': 'info',
            'warning': 'focus-loss',
            'error': 'object-detected'
        };
        return classMap[severity] || 'info';
    }

    updateStats() {
        document.getElementById('focusLossCount').textContent = this.stats.focusLosses;
        document.getElementById('violationCount').textContent = this.stats.violations;
        document.getElementById('integrityScore').textContent = this.stats.integrityScore + '%';
        
        // Update circular progress
        const scoreProgress = document.querySelector('.score-progress');
        const scoreValue = document.querySelector('.score-value');
        const scoreInterpretation = document.getElementById('scoreInterpretation');
        
        scoreProgress.style.setProperty('--score-percentage', this.stats.integrityScore + '%');
        scoreValue.textContent = this.stats.integrityScore;
        scoreInterpretation.textContent = this.getScoreInterpretation(this.stats.integrityScore);

        // Update session in Firestore
        this.updateSessionInFirestore();
    }

    getScoreInterpretation(score) {
        if (score >= 90) return 'Excellent - No concerns detected';
        if (score >= 80) return 'Good - Minor issues detected';
        if (score >= 70) return 'Fair - Some concerns noted';
        if (score >= 60) return 'Poor - Multiple violations detected';
        return 'Critical - Serious integrity issues';
    }

    async updateSessionInFirestore() {
        if (this.sessionDoc) {
            try {
                await this.sessionDoc.update({
                    stats: this.stats,
                    lastActivity: firebase.firestore.FieldValue.serverTimestamp(),
                    eventCount: this.events.length
                });
            } catch (error) {
                console.error('Error updating session:', error);
            }
        }
    }

    updateStatus(elementId, status, text) {
        const element = document.getElementById(elementId);
        if (element) {
            element.className = `status-badge ${status}`;
            element.innerHTML = `<i class="fas fa-circle"></i> ${text}`;
        }
    }

    async toggleRecording() {
        const recordBtn = document.getElementById('recordBtn');
        this.isRecording = !this.isRecording;
        
        if (this.isRecording) {
            recordBtn.classList.add('active');
            recordBtn.innerHTML = '<i class="fas fa-stop"></i>';
            recordBtn.title = 'Stop Recording';
            await this.logEvent('Recording started', 'info', 'fas fa-play');
        } else {
            recordBtn.classList.remove('active');
            recordBtn.innerHTML = '<i class="fas fa-record-vinyl"></i>';
            recordBtn.title = 'Start Recording';
            await this.logEvent('Recording stopped', 'info', 'fas fa-stop');
        }
    }

    toggleFullscreen() {
        const videoContainer = document.querySelector('.video-container');
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        
        if (document.fullscreenElement) {
            document.exitFullscreen();
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
            fullscreenBtn.title = 'Enter Fullscreen';
        } else {
            videoContainer.requestFullscreen();
            fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
            fullscreenBtn.title = 'Exit Fullscreen';
        }
    }

    updateTimer() {
        setInterval(() => {
            if (this.sessionStartTime) {
                const now = new Date();
                const elapsed = now - this.sessionStartTime;
                const minutes = Math.floor(elapsed / 60000);
                const seconds = Math.floor((elapsed % 60000) / 1000);
                document.getElementById('sessionDuration').textContent = 
                    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        }, 1000);
    }

    clearEventLog() {
        const eventLog = document.getElementById('eventLog');
        eventLog.innerHTML = '<div class="no-events"><i class="fas fa-clock"></i><p>No events recorded yet</p></div>';
        this.showToast('Event log cleared from display', 'info');
    }

    async exportEventLog() {
        if (this.events.length === 0) {
            this.showToast('No events to export', 'warning');
            return;
        }

        try {
            const csvData = [
                ['Timestamp', 'Event', 'Severity', 'Candidate'],
                ...this.events.map(event => [
                    event.fullTimestamp ? event.fullTimestamp.toISOString() : event.timestamp,
                    event.message,
                    event.severity,
                    this.getCandidateName()
                ])
            ];
            
            const csvContent = csvData.map(row => row.join(',')).join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `event-log-${this.sessionId}-${Date.now()}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            this.showToast('Event log exported successfully', 'success');
            
        } catch (error) {
            console.error('Error exporting event log:', error);
            this.showToast('Failed to export event log', 'error');
        }
    }

    async shareReport() {
        if (!navigator.share) {
            this.showToast('Sharing not supported on this device', 'warning');
            return;
        }

        try {
            await navigator.share({
                title: `ProctorVision Report - ${this.getCandidateName()}`,
                text: `Proctoring session completed with ${this.stats.integrityScore}% integrity score`,
                url: window.location.href
            });
            await this.logEvent('Report shared', 'info', 'fas fa-share');
        } catch (error) {
            console.error('Error sharing report:', error);
            this.showToast('Failed to share report', 'error');
        }
    }

    showSettingsModal() {
        const modal = document.getElementById('settingsModal');
        modal.classList.remove('hidden');
        
        // Load current settings
        document.getElementById('detectionSensitivity').value = this.settings.detectionSensitivity;
        document.getElementById('focusThreshold').value = this.settings.focusThreshold;
        document.getElementById('noFaceThreshold').value = this.settings.noFaceThreshold;
        document.getElementById('enableAudio').checked = this.settings.enableAudio;
        document.getElementById('enableNotifications').checked = this.settings.enableNotifications;
    }

    hideSettingsModal() {
        const modal = document.getElementById('settingsModal');
        modal.classList.add('hidden');
    }

    saveSettings() {
        // Get values from form
        this.settings = {
            detectionSensitivity: document.getElementById('detectionSensitivity').value,
            focusThreshold: parseInt(document.getElementById('focusThreshold').value),
            noFaceThreshold: parseInt(document.getElementById('noFaceThreshold').value),
            enableAudio: document.getElementById('enableAudio').checked,
            enableNotifications: document.getElementById('enableNotifications').checked
        };

        // Save to localStorage
        localStorage.setItem('proctorvision_settings', JSON.stringify(this.settings));
        
        // Update session in Firestore
        if (this.sessionDoc) {
            this.sessionDoc.update({ settings: this.settings });
        }

        this.hideSettingsModal();
        this.showToast('Settings saved successfully', 'success');
        this.logEvent('Settings updated', 'info', 'fas fa-cog');
    }

    resetSettings() {
        this.settings = {
            detectionSensitivity: 'medium',
            focusThreshold: 5,
            noFaceThreshold: 10,
            enableAudio: true,
            enableNotifications: true
        };

        // Update form
        document.getElementById('detectionSensitivity').value = this.settings.detectionSensitivity;
        document.getElementById('focusThreshold').value = this.settings.focusThreshold;
        document.getElementById('noFaceThreshold').value = this.settings.noFaceThreshold;
        document.getElementById('enableAudio').checked = this.settings.enableAudio;
        document.getElementById('enableNotifications').checked = this.settings.enableNotifications;

        this.showToast('Settings reset to default', 'info');
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('proctorvision_settings');
        if (savedSettings) {
            try {
                this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
            } catch (error) {
                console.error('Error loading settings:', error);
            }
        }
    }

    handleKeyboardShortcuts(e) {
        if (e.ctrlKey || e.metaKey) {
            switch(e.key) {
                case 'r':
                    e.preventDefault();
                    this.toggleRecording();
                    break;
                case 'f':
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case 'p':
                    e.preventDefault();
                    this.reportsManager.generatePDFReport();
                    break;
                case 's':
                    e.preventDefault();
                    this.showSettingsModal();
                    break;
                case 'e':
                    e.preventDefault();
                    this.exportEventLog();
                    break;
            }
        }
        
        if (e.key === 'Escape') {
            this.hideSettingsModal();
        }
    }

    handleVisibilityChange() {
        if (document.hidden) {
            this.logEvent('Browser tab hidden - candidate may have switched tabs', 'warning', 'fas fa-eye-slash');
            this.stats.focusLosses++;
            this.stats.integrityScore = Math.max(0, this.stats.integrityScore - 3);
            this.updateStats();
        } else {
            this.logEvent('Browser tab visible again', 'info', 'fas fa-eye');
        }
    }

    handleBeforeUnload() {
        if (this.sessionDoc) {
            // Use sendBeacon for reliable data sending on page unload
            const data = JSON.stringify({
                sessionId: this.sessionId,
                endTime: new Date().toISOString(),
                finalStats: this.stats,
                eventCount: this.events.length
            });
            
            navigator.sendBeacon('/api/sessions/end', data);
        }
    }

    removeEvent(buttonElement) {
        const eventItem = buttonElement.closest('.event-item');
        if (eventItem) {
            eventItem.style.transition = 'all 0.3s ease';
            eventItem.style.opacity = '0';
            eventItem.style.transform = 'translateX(100%)';
            setTimeout(() => {
                eventItem.remove();
                
                // Show no events message if log is empty
                const eventLog = document.getElementById('eventLog');
                if (eventLog.children.length === 0) {
                    eventLog.innerHTML = '<div class="no-events"><i class="fas fa-clock"></i><p>No events recorded yet</p></div>';
                }
            }, 300);
        }
    }

    sendNotification(message, severity) {
        if ('Notification' in window && Notification.permission === 'granted') {
            const icon = severity === 'error' ? '⚠️' : '⚡';
            new Notification(`ProctorVision Alert`, {
                body: `${icon} ${message}`,
                icon: '/assets/icons/icon-192.png',
                tag: severity,
                requireInteraction: true
            });
        }
    }

    showToast(message, type = 'info', duration = 3000) {
        // Remove existing toasts
        const existingToasts = document.querySelectorAll('.toast');
        existingToasts.forEach(toast => toast.remove());

        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-triangle',
            warning: 'fa-exclamation-circle',
            info: 'fa-info-circle'
        };

        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas ${icons[type] || icons.info}"></i>
                <span>${message}</span>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        toastContainer.appendChild(toast);
        
        // Show toast with animation
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Auto remove toast
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    async endSession() {
        if (this.sessionDoc) {
            try {
                await this.sessionDoc.update({
                    endTime: firebase.firestore.FieldValue.serverTimestamp(),
                    status: 'completed',
                    finalStats: this.stats,
                    duration: Date.now() - this.sessionStartTime.getTime(),
                    totalEvents: this.events.length
                });
                
                await this.logEvent('Session ended', 'info', 'fas fa-stop');
            } catch (error) {
                console.error('Error ending session:', error);
            }
        }
        
        // Clear intervals
        if (this.detectionInterval) {
            clearInterval(this.detectionInterval);
        }

        // Stop camera stream
        const video = document.getElementById('videoElement');
        if (video && video.srcObject) {
            video.srcObject.getTracks().forEach(track => track.stop());
        }
    }

    // Utility method to get current timestamp
    getCurrentTimestamp() {
        return new Date().toLocaleTimeString('en-US', {
            hour12: true,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    // Method to calculate session statistics
    getSessionSummary() {
        const duration = this.sessionStartTime ? 
            Math.floor((Date.now() - this.sessionStartTime.getTime()) / 1000) : 0;
        
        return {
            candidateName: this.getCandidateName(),
            candidateEmail: this.currentUser?.email || 'Unknown',
            sessionId: this.sessionId,
            duration: duration,
            durationFormatted: this.formatDuration(duration),
            stats: { ...this.stats },
            eventCount: this.events.length,
            startTime: this.sessionStartTime,
            endTime: new Date()
        };
    }

    formatDuration(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
}

// Detection Manager Class
class DetectionManager {
    constructor(app) {
        this.app = app;
        this.lastFaceDetected = Date.now();
        this.lookingAwayStartTime = null;
        this.isModelLoaded = false;
    }

    async loadModels() {
        try {
            // Simulate AI model loading
            await new Promise(resolve => setTimeout(resolve, 2000));
            this.isModelLoaded = true;
            await this.app.logEvent('AI models loaded successfully', 'info', 'fas fa-brain');
        } catch (error) {
            console.error('Model loading failed:', error);
            await this.app.logEvent('Model loading failed', 'error', 'fas fa-exclamation-triangle');
        }
    }

    runDetection() {
        this.simulateFaceDetection();
        this.simulateGazeDetection();
        this.simulateObjectDetection();
        this.addDetectionMarkers();
    }

    simulateFaceDetection() {
        const scenarios = [
            { faces: 0, probability: 0.04 },  // No face
            { faces: 1, probability: 0.88 },  // Normal - one face
            { faces: 2, probability: 0.06 },  // Multiple faces
            { faces: 3, probability: 0.02 }   // Many faces
        ];

        scenarios.forEach(scenario => {
            if (Math.random() < scenario.probability) {
                if (scenario.faces === 0) {
                    this.handleNoFaceDetected();
                } else if (scenario.faces > 1) {
                    this.handleMultipleFaces(scenario.faces);
                } else {
                    this.lastFaceDetected = Date.now();
                }
            }
        });
    }

    simulateGazeDetection() {
        const gazeDirections = ['center', 'left', 'right', 'up', 'down'];
        const direction = gazeDirections[Math.floor(Math.random() * gazeDirections.length)];
        
        if (direction !== 'center' && Math.random() < 0.25) {
            this.handleFocusLoss(direction);
        }
    }

    simulateObjectDetection() {
        const objects = [
            { name: 'mobile phone', icon: 'fas fa-mobile-alt', probability: 0.06 },
            { name: 'book', icon: 'fas fa-book', probability: 0.04 },
            { name: 'notes/paper', icon: 'fas fa-sticky-note', probability: 0.03 },
            { name: 'secondary device', icon: 'fas fa-laptop', probability: 0.02 },
            { name: 'smartwatch', icon: 'fas fa-clock', probability: 0.01 }
        ];

        objects.forEach(object => {
            if (Math.random() < object.probability) {
                this.handleObjectDetected(object.name, object.icon);
            }
        });
    }

    async handleNoFaceDetected() {
        const timeSinceLastFace = Date.now() - this.lastFaceDetected;
        if (timeSinceLastFace > this.app.settings.noFaceThreshold * 1000) {
            await this.app.logEvent('No face detected - candidate may have left', 'warning', 'fas fa-user-slash');
            this.app.stats.integrityScore = Math.max(0, this.app.stats.integrityScore - 4);
            this.app.updateStats();
        }
    }

    async handleMultipleFaces(count) {
        await this.app.logEvent(`Multiple faces detected (${count} faces)`, 'error', 'fas fa-users');
        this.app.stats.violations++;
        this.app.stats.integrityScore = Math.max(0, this.app.stats.integrityScore - 10);
        this.app.updateStats();
    }

    async handleFocusLoss(direction) {
        await this.app.logEvent(`Focus lost - looking ${direction}`, 'warning', 'fas fa-eye-slash');
        this.app.stats.focusLosses++;
        this.app.stats.integrityScore = Math.max(0, this.app.stats.integrityScore - 3);
        this.app.updateStats();
    }

    async handleObjectDetected(objectName, icon) {
        await this.app.logEvent(`Unauthorized object detected: ${objectName}`, 'error', icon);
        this.app.stats.violations++;
        this.app.stats.integrityScore = Math.max(0, this.app.stats.integrityScore - 6);
        this.app.updateStats();
    }

    addDetectionMarkers() {
        if (Math.random() < 0.3) {
            const overlay = document.getElementById('videoOverlay');
            const marker = document.createElement('div');
            marker.className = 'detection-marker';
            
            const x = Math.random() * 60 + 20;
            const y = Math.random() * 60 + 20;
            
            marker.style.left = x + '%';
            marker.style.top = y + '%';
            marker.style.width = '120px';
            marker.style.height = '80px';
            
            const label = document.createElement('div');
            label.className = 'detection-label';
            label.textContent = Math.random() > 0.5 ? 'Face Detected' : 'Monitoring';
            marker.appendChild(label);
            
            overlay.appendChild(marker);
            
            setTimeout(() => {
                if (marker.parentNode) {
                    marker.parentNode.removeChild(marker);
                }
            }, 2000);
        }
    }
}

// Initialize the application
let app;

document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Check if Firebase is properly configured
        if (!window.firebaseServices) {
            throw new Error('Firebase services not initialized');
        }

        // Initialize the main application
        app = new ProctorVisionApp();
        
        // Make app globally available for event handlers
        window.app = app;
        
        console.log('ProctorVision application loaded successfully');
        
    } catch (error) {
        console.error('Failed to initialize ProctorVision:', error);
        
        // Show error message to user
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100vh; background: #0f172a; color: white; font-family: Inter, sans-serif; text-align: center;">
                <div>
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ef4444; margin-bottom: 1rem;"></i>
                    <h2>Application Failed to Load</h2>
                    <p>Please refresh the page or contact support if the problem persists.</p>
                    <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.5rem 1rem; background: #6366f1; border: none; color: white; border-radius: 0.5rem; cursor: pointer;">
                        Refresh Page
                    </button>
                </div>
            </div>
        `;
    }
});

// Handle page visibility changes for additional security
document.addEventListener('visibilitychange', () => {
    if (app && document.hidden) {
        app.handleVisibilityChange();
    }
});