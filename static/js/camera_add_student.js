// camera_add_student.js - Enhanced with better UX

// Toast notification
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="d-flex align-items-center">
      <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'} me-2"></i>
      <span>${message}</span>
    </div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

const saveInfoBtn = document.getElementById("saveInfoBtn");
const startCaptureBtn = document.getElementById("startCaptureBtn");
const addStudentBtn = document.getElementById("addStudentBtn");
const video = document.getElementById("video");
const captureStatus = document.getElementById("captureStatus");
const progressBar = document.getElementById("progressBar");

let student_id = null;
let captured = 0;
const maxImages = 50;
let images = [];
let stream = null;

document.getElementById("studentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  saveInfoBtn.disabled = true;
  saveInfoBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Saving...';
  
  const fd = new FormData(e.target);
  try {
    const res = await fetch("/add_student", { method: "POST", body: fd });
    if (!res.ok) {
      showToast("Failed to save student info", "error");
      saveInfoBtn.disabled = false;
      saveInfoBtn.innerHTML = '<i class="fas fa-save me-1"></i>Save Info';
      return;
    }
    const j = await res.json();
    student_id = j.student_id;
    showToast("Student info saved! Now capture face images.", "success");
    startCaptureBtn.disabled = false;
    saveInfoBtn.innerHTML = '<i class="fas fa-check me-1"></i>Saved';
  } catch (err) {
    showToast("Error saving student info", "error");
    saveInfoBtn.disabled = false;
    saveInfoBtn.innerHTML = '<i class="fas fa-save me-1"></i>Save Info';
  }
});

startCaptureBtn.addEventListener("click", async () => {
  startCaptureBtn.disabled = true;
  startCaptureBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Starting...';
  
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    video.srcObject = stream;
    await video.play();
    showToast("Camera started. Capturing images...", "info");
    captureImagesLoop();
  } catch (err) {
    showToast("Camera access error: " + err.message, "error");
    startCaptureBtn.disabled = false;
    startCaptureBtn.innerHTML = '<i class="fas fa-camera me-1"></i>Start Capture (50)';
  }
});

async function captureImagesLoop() {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  const ctx = canvas.getContext("2d");

  while (captured < maxImages) {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", 0.9));
    images.push(blob);
    captured++;
    
    const percentage = Math.round((captured / maxImages) * 100);
    captureStatus.innerHTML = `<i class="fas fa-images me-2"></i>Captured ${captured} / ${maxImages}`;
    progressBar.style.width = `${percentage}%`;
    progressBar.textContent = `${percentage}%`;
    
    await new Promise(r => setTimeout(r, 200));
  }

  showToast("All images captured! Uploading...", "info");
  
  // Upload all images
  const form = new FormData();
  form.append("student_id", student_id);
  images.forEach((b, i) => form.append("images[]", b, `img_${i}.jpg`));
  
  try {
    const resp = await fetch("/upload_face", { method: "POST", body: form });
    if (resp.ok) {
      showToast("Images uploaded successfully!", "success");
      addStudentBtn.disabled = false;
    } else {
      showToast("Upload failed. Please try again.", "error");
    }
  } catch (err) {
    showToast("Error uploading images", "error");
  }

  // Stop camera
  if (stream) stream.getTracks().forEach(t => t.stop());
}

addStudentBtn.addEventListener("click", () => {
  showToast("Student added successfully!", "success");
  setTimeout(() => {
    window.location.href = "/";
  }, 1000);
});
