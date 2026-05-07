// public/JS/addEmployeeCamera.js

let mediaStream = null;

document.addEventListener("DOMContentLoaded", () => {
  const openBtn = document.getElementById("openCameraBtn");
  const modal = document.getElementById("cameraModal");
  const video = document.getElementById("cameraVideo");
  const captureBtn = document.getElementById("captureBtn");
  const closeBtn = document.getElementById("closeCameraBtn");
  const canvas = document.getElementById("cameraCanvas");
  const capturedImageInput = document.getElementById("capturedImage");
  const avatarBox = document.getElementById("avatarBox");
  const avatarEmoji = document.getElementById("avatarEmoji");

  if (!openBtn) return; // Safety check if element does not exist

  // Open camera / show modal
  openBtn.addEventListener("click", async () => {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user", // Default to front camera
        },
        audio: false,
      });

      if (video) {
        video.srcObject = mediaStream;
        await video.play().catch((err) => console.warn("Video play was interrupted:", err));
      }

      if (modal) {
        modal.style.display = "flex";
      }
    } catch (err) {
      console.error("Enterprise Logger: Error accessing camera:", err);
      
      let errorMessage = "Unable to access camera. Please allow camera permission.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errorMessage = "Camera access denied. Please enable permissions in your browser settings.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        errorMessage = "No camera device detected. Please check your connection.";
      }
      
      alert(errorMessage);
    }
  });

  // Close camera / hide modal
  const closeCamera = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    
    if (video) {
      video.srcObject = null;
    }

    if (modal) {
      modal.style.display = "none";
    }
  };

  if (closeBtn) {
    closeBtn.addEventListener("click", closeCamera);
  }

  // Capture frame
  if (captureBtn) {
    captureBtn.addEventListener("click", () => {
      if (!mediaStream) return;
      if (!canvas || !video || !capturedImageInput || !avatarBox) return;

      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;

      canvas.width = videoWidth;
      canvas.height = videoHeight;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, videoWidth, videoHeight);

        // Get base64 image (Compressed JPEG)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        capturedImageInput.value = dataUrl; // Send to server on form submit

        // Preview inside avatar box
        const existingImg = document.getElementById("avatarPreview");
        if (existingImg) {
          existingImg.remove();
        }

        const img = document.createElement("img");
        img.id = "avatarPreview";
        img.src = dataUrl;
        img.className = "avatar-preview";
        avatarBox.appendChild(img);

        // Hide original emoji
        if (avatarEmoji) {
          avatarEmoji.style.display = "none";
        }

        // Close camera after capture
        closeCamera();
      }
    });
  }
});