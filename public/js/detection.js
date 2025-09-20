// ================================
// ProctorVision Detection System
// ================================

// Global Variables
let isDetecting = false;
let stream = null;
let model = null;
let detectionLoop = null;

// ================================
// Load AI Model
// ================================
async function loadModel() {
    try {
        console.log("🔄 Loading AI detection model...");
        updateDetectionStatus("loading", "Loading AI Model...", "fa-spinner fa-spin");
        
        // Simulate AI model loading (replace with actual TensorFlow.js model loading)
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        model = { 
            loaded: true, 
            name: "ProctorVision AI Model v1.0",
            confidence: 0.85
        };
        
        console.log("✅ AI model loaded successfully:", model.name);
        return model;
    } catch (error) {
        console.error("❌ Error loading AI model:", error);
        throw error;
    }
}

// ================================
// Start Camera + Detection
// ================================
async function startDetection() {
    try {
        if (isDetecting) {
            console.log("⚠️ Detection already running...");
            return;
        }

        console.log("🚀 Starting ProctorVision detection system...");

        // Load AI model if not loaded
        if (!model) {
            await loadModel();
        }

        // Get video element
        const video = document.getElementById("videoElement");
        if (!video) {
            throw new Error("Video element with ID 'videoElement' not found!");
        }

        // Request camera access
        updateDetectionStatus("loading", "Requesting Camera Access...", "fa-spinner fa-spin");
        console.log("📷 Requesting camera permissions...");
        
        stream = await navigator.mediaDevices.getUserMedia({
            video: { 
                width: { ideal: 1280, min: 640 }, 
                height: { ideal: 720, min: 480 },
                frameRate: { ideal: 30, min: 15 }
            },
            audio: false
        });

        console.log("✅ Camera access granted");

        // Set video source and wait for it to be ready
        video.srcObject = stream;
        await video.play();

        // Show video, hide placeholder
        video.style.display = 'block';
        const placeholder = document.getElementById('videoPlaceholder');
        if (placeholder) {
            placeholder.style.display = 'none';
        }

        // Start detection system
        isDetecting = true;
        updateDetectionStatus("active", "AI Detection Active", "fa-eye");
        
        // Update global app camera status if available
        if (window.app) {
            window.app.updateStatus('cameraStatus', 'active', 'Camera Online');
        }

        // Start detection loop
        startDetectionLoop();

        // Update button states
        updateButtonStates(true);

        console.log("🎯 ProctorVision detection system started successfully");
        
        // Log to app if available
        if (window.app) {
            await window.app.logEvent('Camera and detection started', 'info', 'fas fa-video');
        }

    } catch (error) {
        console.error("❌ Error starting detection:", error);
        await handleCameraError(error);
    }
}

// ================================
// Stop Camera + Detection
// ================================
function stopDetection() {
    try {
        console.log("🛑 Stopping ProctorVision detection system...");

        // Stop camera stream
        if (stream) {
            stream.getTracks().forEach(track => {
                track.stop();
                console.log("📷 Camera track stopped:", track.kind);
            });
            stream = null;
        }
        
        // Stop detection
        isDetecting = false;
        if (detectionLoop) {
            clearInterval(detectionLoop);
            detectionLoop = null;
        }
        
        // Reset video element
        const video = document.getElementById("videoElement");
        if (video) {
            video.srcObject = null;
            video.style.display = 'none';
        }
        
        // Show placeholder
        const placeholder = document.getElementById('videoPlaceholder');
        if (placeholder) {
            placeholder.style.display = 'flex';
        }
        
        // Update status
        updateDetectionStatus("inactive", "Detection Stopped", "fa-eye-slash");
        
        // Update global app status
        if (window.app) {
            window.app.updateStatus('cameraStatus', 'inactive', 'Camera Offline');
        }

        // Update button states
        updateButtonStates(false);

        console.log("✅ Detection system stopped successfully");
        
        // Log to app if available
        if (window.app) {
            window.app.logEvent('Camera and detection stopped', 'info', 'fas fa-stop');
        }
        
    } catch (error) {
        console.error("❌ Error stopping detection:", error);
    }
}

// ================================
// Detection Loop
// ================================
function startDetectionLoop() {
    // Clear any existing loop
    if (detectionLoop) {
        clearInterval(detectionLoop);
    }
    
    // Start new detection loop every 3 seconds
    detectionLoop = setInterval(() => {
        if (!isDetecting) {
            clearInterval(detectionLoop);
            return;
        }
        
        runDetectionCycle();
    }, 3000);
    
    console.log("🔄 Detection loop started");
}

// ================================
// Run Detection Cycle
// ================================
function runDetectionCycle() {
    try {
        // Simulate AI detection results
        simulateDetectionEvents();
        
        // Add visual detection markers
        addDetectionMarkers();
        
    } catch (error) {
        console.error("❌ Detection cycle error:", error);
    }
}

// ================================
// Simulate Detection Events
// ================================
function simulateDetectionEvents() {
    // Define detection scenarios with probabilities
    const scenarios = [
        { 
            event: 'Normal monitoring - face detected', 
            probability: 0.6, 
            type: 'info',
            action: 'none'
        },
        { 
            event: 'Focus lost - looking away', 
            probability: 0.12, 
            type: 'warning',
            action: 'focus_loss'
        },
        { 
            event: 'Multiple faces detected', 
            probability: 0.05, 
            type: 'error',
            action: 'violation'
        },
        { 
            event: 'No face detected', 
            probability: 0.08, 
            type: 'warning',
            action: 'focus_loss'
        },
        { 
            event: 'Unauthorized object detected', 
            probability: 0.07, 
            type: 'error',
            action: 'violation'
        },
        {
            event: 'Looking at secondary screen',
            probability: 0.06,
            type: 'warning',
            action: 'focus_loss'
        },
        {
            event: 'Phone detected in frame',
            probability: 0.04,
            type: 'error',
            action: 'violation'
        }
    ];
    
    // Run detection for each scenario
    scenarios.forEach(async (scenario) => {
        if (Math.random() < scenario.probability) {
            console.log(`🔍 Detection: ${scenario.event}`);
            
            // Update app stats if available
            if (window.app && scenario.action !== 'none') {
                if (scenario.action === 'focus_loss') {
                    window.app.stats.focusLosses++;
                    window.app.stats.integrityScore = Math.max(0, window.app.stats.integrityScore - 3);
                } else if (scenario.action === 'violation') {
                    window.app.stats.violations++;
                    window.app.stats.integrityScore = Math.max(0, window.app.stats.integrityScore - 6);
                }
                
                // Log event and update stats
                await window.app.logEvent(scenario.event, scenario.type, getEventIcon(scenario.type));
                window.app.updateStats();
            }
        }
    });
}

// ================================
// Add Visual Detection Markers
// ================================
function addDetectionMarkers() {
    const overlay = document.getElementById('videoOverlay');
    if (!overlay || Math.random() > 0.4) return; // 40% chance to show marker

    const marker = document.createElement('div');
    marker.className = 'detection-marker';
    marker.style.cssText = `
        position: absolute;
        border: 2px solid #6366f1;
        border-radius: 8px;
        background: rgba(99, 102, 241, 0.1);
        backdrop-filter: blur(4px);
        animation: pulse 2s infinite;
        pointer-events: none;
    `;
    
    // Random position within safe bounds
    const x = 10 + Math.random() * 70; // 10-80%
    const y = 10 + Math.random() * 70; // 10-80%
    const width = 80 + Math.random() * 60; // 80-140px
    const height = 50 + Math.random() * 40; // 50-90px
    
    marker.style.left = x + '%';
    marker.style.top = y + '%';
    marker.style.width = width + 'px';
    marker.style.height = height + 'px';
    
    // Add detection label
    const label = document.createElement('div');
    label.style.cssText = `
        position: absolute;
        top: -25px;
        left: 0;
        background: #6366f1;
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
    `;
    
    const labels = ['Face Tracked', 'Monitoring', 'AI Detection', 'Face Detected'];
    label.textContent = labels[Math.floor(Math.random() * labels.length)];
    marker.appendChild(label);
    
    overlay.appendChild(marker);
    
    // Remove marker after 2.5 seconds
    setTimeout(() => {
        if (marker.parentNode) {
            marker.remove();
        }
    }, 2500);
}

// ================================
// Handle Camera Errors
// ================================
async function handleCameraError(error) {
    updateDetectionStatus("error", "Camera Error", "fa-exclamation-triangle");
    
    // Update global app status
    if (window.app) {
        window.app.updateStatus('cameraStatus', 'error', 'Camera Error');
    }

    let userMessage = "Unable to access camera. ";
    let technicalMessage = error.message;
    
    // Provide specific error messages
    switch (error.name) {
        case "NotAllowedError":
            userMessage = "Camera access denied. Please allow camera permissions in your browser settings and refresh the page.";
            break;
        case "NotFoundError":
            userMessage = "No camera found on this device. Please connect a camera and try again.";
            break;
        case "NotReadableError":
            userMessage = "Camera is already in use by another application. Please close other apps using the camera and try again.";
            break;
        case "OverconstrainedError":
            userMessage = "Camera settings not supported by your device. Try using a different camera or browser.";
            break;
        case "SecurityError":
            userMessage = "Camera access blocked due to security settings. Please check your browser security settings.";
            break;
        default:
            userMessage += "Please check your camera permissions and ensure you're using HTTPS.";
    }

    console.error("📷 Camera Error Details:", {
        name: error.name,
        message: error.message,
        userMessage: userMessage
    });

    // Show user-friendly error
    if (window.app) {
        window.app.showToast(userMessage, 'error', 5000);
        await window.app.logEvent(`Camera error: ${error.name}`, 'error', 'fas fa-exclamation-triangle');
    } else {
        alert(userMessage);
    }

    // Show placeholder with error message
    const video = document.getElementById("videoElement");
    const placeholder = document.getElementById('videoPlaceholder');
    
    if (video) video.style.display = 'none';
    if (placeholder) {
        placeholder.style.display = 'flex';
        const errorMsg = placeholder.querySelector('p');
        if (errorMsg) {
            errorMsg.textContent = 'Camera Error: ' + error.name;
        }
    }
    
    // Reset button states
    updateButtonStates(false);
}

// ================================
// Update Detection Status UI
// ================================
function updateDetectionStatus(status, message, icon) {
    const statusElement = document.getElementById("detectionStatus");
    if (!statusElement) return;

    statusElement.innerHTML = `<i class="fa ${icon}"></i> ${message}`;

    // Reset classes and apply new status
    statusElement.className = "status-badge";
    statusElement.classList.add(`status-${status}`);
    
    console.log(`📊 Status updated: ${status} - ${message}`);
}

// ================================
// Update Button States
// ================================
function updateButtonStates(isActive) {
    const startBtn = document.getElementById('startCameraBtn');
    const stopBtn = document.getElementById('stopCameraBtn');
    const enableBtn = document.getElementById('enableCameraBtn');
    
    if (startBtn) {
        startBtn.disabled = isActive;
        startBtn.innerHTML = isActive ? 
            '<i class="fas fa-spinner fa-spin"></i> Running...' : 
            '<i class="fas fa-play"></i> Start Camera';
    }
    
    if (stopBtn) {
        stopBtn.disabled = !isActive;
    }
    
    if (enableBtn) {
        enableBtn.style.display = isActive ? 'none' : 'block';
    }
}

// ================================
// Get Event Icon Based on Type
// ================================
function getEventIcon(type) {
    const iconMap = {
        'info': 'fas fa-info-circle',
        'warning': 'fas fa-exclamation-triangle',
        'error': 'fas fa-exclamation-circle'
    };
    return iconMap[type] || 'fas fa-circle';
}

// ================================
// Initialize Detection System
// ================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('ProctorVision Detection System Initialized');
    
    // Set initial button states
    updateButtonStates(false);
    
    // Set initial video state
    const video = document.getElementById('videoElement');
    const placeholder = document.getElementById('videoPlaceholder');
    
    if (video) {
        video.style.display = 'none';
    }
    
    if (placeholder) {
        placeholder.style.display = 'flex';
    }
    
    // Set initial status
    updateDetectionStatus('inactive', 'Ready to Start', 'fa-eye-slash');
    
    console.log('Detection system ready. Click "Start Camera" to begin.');
});

// ================================
// Cleanup on Page Unload
// ================================
window.addEventListener('beforeunload', function() {
    if (isDetecting) {
        stopDetection();
    }
});

// ================================
// Global Functions for Testing
// ================================
window.testDetectionSystem = function() {
    console.log('Testing Detection System:');
    console.log('- Video element exists:', !!document.getElementById('videoElement'));
    console.log('- Start button exists:', !!document.getElementById('startCameraBtn'));
    console.log('- Placeholder exists:', !!document.getElementById('videoPlaceholder'));
    console.log('- Model loaded:', !!model);
    console.log('- Detection active:', isDetecting);
    
    return {
        videoElement: !!document.getElementById('videoElement'),
        startButton: !!document.getElementById('startCameraBtn'),
        modelLoaded: !!model,
        detecting: isDetecting
    };
};

// Export functions for global access
window.startDetection = startDetection;
window.stopDetection = stopDetection;
window.loadModel = loadModel;