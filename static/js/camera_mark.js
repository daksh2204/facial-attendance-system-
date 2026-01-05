// camera_mark.js - Enhanced with better UX and notifications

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

const startMarkBtn = document.getElementById("startMarkBtn");
const stopMarkBtn = document.getElementById("stopMarkBtn");
const markVideo = document.getElementById("markVideo");
const markStatus = document.getElementById("markStatus");
const recognizedList = document.getElementById("recognizedList");

let markStream = null;
let markInterval = null;
let recognizedIds = new Set();

startMarkBtn.addEventListener("click", async () => {
  startMarkBtn.disabled = true;
  stopMarkBtn.disabled = false;
  startMarkBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Starting...';
  
  try {
    markStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    markVideo.srcObject = markStream;
    await markVideo.play();
    
    markStatus.innerHTML = '<i class="fas fa-spinner fa-spin me-2 text-primary"></i><span>Scanning for faces...</span>';
    startMarkBtn.innerHTML = '<i class="fas fa-play me-1"></i>Start';
    showToast("Face recognition started", "success");
    
    markInterval = setInterval(captureAndRecognize, 1200);
  } catch (err) {
    showToast("Camera error: " + err.message, "error");
    startMarkBtn.disabled = false;
    stopMarkBtn.disabled = true;
    startMarkBtn.innerHTML = '<i class="fas fa-play me-1"></i>Start';
  }
});

stopMarkBtn.addEventListener("click", () => {
  if (markInterval) clearInterval(markInterval);
  if (markStream) markStream.getTracks().forEach(t => t.stop());
  
  startMarkBtn.disabled = false;
  stopMarkBtn.disabled = true;
  markStatus.innerHTML = '<i class="fas fa-stop-circle text-danger me-2"></i><span>Recognition stopped</span>';
  showToast("Face recognition stopped", "info");
});

async function captureAndRecognize() {
  const canvas = document.createElement("canvas");
  canvas.width = markVideo.videoWidth || 640;
  canvas.height = markVideo.videoHeight || 480;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(markVideo, 0, 0, canvas.width, canvas.height);
  
  const blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.85));
  const fd = new FormData();
  fd.append("image", blob, "snap.jpg");
  
  try {
    const res = await fetch("/recognize_face", { method: "POST", body: fd });
    const j = await res.json();
    
    if (j.recognized) {
      const confidence = Math.round(j.confidence * 100);
      
      if (j.already_marked) {
        markStatus.innerHTML = `
          <i class="fas fa-info-circle text-info me-2"></i>
          <span><strong>${j.name}</strong> - Attendance already marked today</span>
        `;
        showToast(`${j.name} already marked today`, "info");
      } else {
        markStatus.innerHTML = `
          <i class="fas fa-check-circle text-success me-2"></i>
          <span><strong>${j.name}</strong> recognized (${confidence}% confidence)</span>
        `;
        
        if (!recognizedIds.has(j.student_id)) {
          recognizedIds.add(j.student_id);
          updateRecognizedCount();
          
          const li = document.createElement("div");
          li.className = "list-group-item fade-in d-flex justify-content-between align-items-center";
          li.innerHTML = `
            <div>
              <i class="fas fa-user-check text-success me-2"></i>
              <strong>${j.name}</strong>
              <br>
              <small class="text-muted">
                <i class="fas fa-calendar me-1"></i>${new Date().toLocaleDateString()}
              </small>
            </div>
            <span class="badge bg-success">${confidence}%</span>
          `;
          recognizedList.prepend(li);
          
          showToast(`Attendance marked for ${j.name}`, "success");
        }
      }
    } else {
      if (j.error) {
        markStatus.innerHTML = `<i class="fas fa-exclamation-triangle text-warning me-2"></i><span>${j.error}</span>`;
      } else {
        markStatus.innerHTML = `<i class="fas fa-search me-2 text-muted"></i><span>No face recognized</span>`;
      }
    }
  } catch (err) {
    console.error(err);
    markStatus.innerHTML = `<i class="fas fa-times-circle text-danger me-2"></i><span>Recognition error</span>`;
  }
}

function updateRecognizedCount() {
  const countElem = document.getElementById('recognizedCount');
  if (countElem) {
    countElem.textContent = recognizedIds.size;
  }
}
