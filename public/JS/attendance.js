// public/JS/attendance.js

document.addEventListener("DOMContentLoaded", () => {
  const video = document.getElementById('video');
  const captureBtn = document.getElementById('captureBtn');
  const submitBtn = document.getElementById('submitBtn');
  const retakeBtn = document.getElementById('retakeBtn');
  const loadingStatus = document.getElementById('loading-status');
  const captureStatus = document.getElementById('capture-status');
  const canvas = document.getElementById('canvas');
  const previewImg = document.getElementById('captured-preview');

  let capturedDescriptor = null;
  let mediaStream = null;

  // 1. Load Face-API Models
  async function loadModels() {
    if (loadingStatus) {
      loadingStatus.style.display = 'block';
      loadingStatus.innerText = "⏳ Loading face recognition models...";
    }
    try {
      // Models ka sahi path check karein
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models')
      ]);
      
      if (loadingStatus) {
        loadingStatus.innerText = "✅ Models Loaded! Starting Camera...";
        setTimeout(() => { loadingStatus.style.display = 'none'; }, 2000);
      }
      
      if (captureStatus) {
        captureStatus.style.display = 'block';
        captureStatus.style.color = "#4ade80"; // Green
        captureStatus.innerText = "Camera is active. Position your face inside the circle.";
      }
      
      if (captureBtn) {
        captureBtn.disabled = false; // Button enable karein
      }
      startVideo();
    } catch (err) {
      console.error("Enterprise Logger: Model Loading Error:", err);
      if (loadingStatus) {
        loadingStatus.style.display = 'block';
        loadingStatus.innerText = "❌ Error loading models. Check console logs.";
      }
    }
  }

  // 2. Start Camera Stream safely
  function startVideo() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ 
        video: { width: 320, height: 320, facingMode: "user" }, 
        audio: false 
      })
      .then(stream => {
        mediaStream = stream;
        if (video) {
          video.srcObject = stream;
          video.style.display = 'block';
          
          // Wait for video to be loaded before playing
          video.onloadedmetadata = () => {
            video.play().catch(e => console.warn("Video auto-play prevented:", e));
          };
        }
        if (previewImg) {
          previewImg.style.display = 'none';
        }
        if (captureBtn) {
          captureBtn.disabled = false;
        }
      })
      .catch(err => {
        console.error("Enterprise Logger: Camera Error:", err);
        if (captureStatus) {
          captureStatus.style.display = 'block';
          captureStatus.style.color = "#ef4444"; // Red
          captureStatus.innerText = "❌ Camera access denied. Allow from browser's address bar.";
        }
      });
    }
  }

  // Stop current camera stream
  function stopCamera() {
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
      mediaStream = null;
    }
    if (video) {
      video.srcObject = null;
    }
  }

  // 3. Capture & Detect Face
  if (captureBtn) {
    captureBtn.addEventListener('click', async () => {
      console.log("📸 Capture button was clicked");

      if (!video || !canvas) return;

      // Check if video is loaded
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        alert("⚠️ Camera is still starting up. Please wait a few seconds and try again.");
        return;
      }

      const context = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      try {
        let detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceDescriptor();

        // Fallback to standard detector agar tiny detect na kare
        if (!detection) {
          console.warn("Enterprise Logger: Tiny detector failed; attempting fallback detection.");
          detection = await faceapi.detectSingleFace(video)
            .withFaceLandmarks()
            .withFaceDescriptor();
        }

        if (!detection) {
          alert("❌ Face not detected clearly! Please ensure good lighting and align your face properly inside the circle.");
          return;
        }

        capturedDescriptor = Array.from(detection.descriptor);

        // UI Views Toggle
        video.style.display = 'none';
        if (previewImg) {
          previewImg.src = canvas.toDataURL('image/jpeg', 0.9);
          previewImg.style.display = 'block';
        }
        
        captureBtn.style.display = 'none';
        if (submitBtn) submitBtn.style.display = 'inline-block';
        if (retakeBtn) retakeBtn.style.display = 'inline-block';
        
        if (captureStatus) {
          captureStatus.style.display = 'block';
          captureStatus.style.color = "#4ade80";
          captureStatus.innerText = "Face captured and verified! Click Submit Attendance.";
        }
        
        stopCamera();
      } catch (err) {
        console.error("Enterprise Logger: Detection processing error:", err);
        alert("⚠️ Error processing face features. Please check the console.");
      }
    });
  }

  // 4. Retake Logic
  if (retakeBtn) {
    retakeBtn.addEventListener('click', () => {
      if (video) video.style.display = 'block';
      if (previewImg) previewImg.style.display = 'none';
      capturedDescriptor = null;

      if (captureBtn) captureBtn.style.display = 'inline-block';
      if (submitBtn) submitBtn.style.display = 'none';
      if (retakeBtn) retakeBtn.style.display = 'none';
      
      if (captureStatus) {
        captureStatus.style.display = 'none';
      }
      
      startVideo();
    });
  }

  // 5. Submit Attendance to Backend
  if (submitBtn) {
    submitBtn.addEventListener('click', () => {
      let empIdEl = document.querySelector('.dashboard-subtitle strong');
      let Employee_Id = empIdEl ? empIdEl.innerText.trim() : "";

      if (!Employee_Id) {
        const altEl = document.querySelector('.attendance-section .dashboard-subtitle strong');
        Employee_Id = altEl ? altEl.innerText.trim() : "";
      }

      if (!Employee_Id) {
        alert("Employee ID is missing from the page!");
        return;
      }

      if (!capturedDescriptor) {
        alert("⚠️ Please capture the image first.");
        return;
      }

      if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
      }

      // Capture location on submit
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          try {
            const response = await fetch('/api/face/verify-attendance', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                Employee_Id: Employee_Id,
                descriptor: capturedDescriptor,
                lat: lat,
                lng: lng
              })
            });

            const result = await response.json();
            if (result.success || result.msg) {
              alert("Attendance Marked Successfully! ✅");
              window.location.href = '/employee/dashboard';
            } else {
              alert("Failed: " + (result.message || result.msg || "Server validation error"));
            }
          } catch (err) {
            console.error("Enterprise Logger: Error during request submission:", err);
            alert("⚠️ An error occurred during submission.");
          }
        },
        (err) => {
          alert("⚠️ Please allow location permissions to mark attendance.");
          console.error("Enterprise Logger: Geolocation Access Error:", err);
        }
      );
    });
  }

  // Initialize
  loadModels();
});