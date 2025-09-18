// ================================
// Global Variables
// ================================
let isDetecting = false;
let stream = null;
let model = null;
const videoElement = document.getElementById("cameraFeed");

// ================================
// Start Camera + Detection
// ================================
async function startDetection() {
    try {
        if (isDetecting) {
            console.log("Detection already running...");
            return;
        }

        if (!model) await loadModel();

        stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 },
            audio: false
        });

        videoElement.srcObject = stream;
        await videoElement.play();

        isDetecting = true;
        updateDetectionStatus("active", "Camera Active - Detecting...", "fa-eye");

        detectLoop();
    } catch (error) {
        console.error("Error accessing camera:", error.name, error.message);
        updateDetectionStatus("error", "Camera Error", "fa-exclamation-triangle");

        if (error.name === "NotAllowedError") {
            alert("Camera access denied. Please allow camera permissions in your browser.");
        } else if (error.name === "NotFoundError") {
            alert("No camera found on this device.");
        } else if (error.name === "NotReadableError") {
            alert("Camera is already in use by another application.");
        } else {
            alert("Unable to access camera. Please check permissions and HTTPS.");
        }
    }
}

// ================================
// Stop Camera + Detection
// ================================
function stopDetection() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    isDetecting = false;
    updateDetectionStatus("inactive", "Camera Stopped", "fa-eye-slash");
}

// ================================
// Update Detection Status (UI)
// ================================
function updateDetectionStatus(status, message, icon) {
    const statusElement = document.getElementById("detectionStatus");
    if (!statusElement) return;

    statusElement.innerHTML = `<i class="fa ${icon}"></i> ${message}`;

    statusElement.className = "status-badge"; // reset
    statusElement.classList.add(`status-${status}`);
}
