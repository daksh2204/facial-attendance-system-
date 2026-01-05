// dashboard.js - Enhanced with real-time updates and better UX

// Toast notification system
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="d-flex align-items-center">
      <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'} me-2"></i>
      <span>${message}</span>
    </div>
  `;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Update dashboard stats
async function updateDashboardStats() {
  try {
    const res = await fetch('/dashboard_stats');
    const data = await res.json();
    
    document.getElementById('totalStudents').textContent = data.total_students;
    document.getElementById('todayAttendance').textContent = data.unique_today;
    document.getElementById('attendanceRate').textContent = data.attendance_rate + '%';
    document.getElementById('totalRecords').textContent = data.total_records;
  } catch (e) {
    console.error('Failed to fetch stats:', e);
  }
}

// Update recent activity
async function updateRecentActivity() {
  try {
    const res = await fetch('/attendance_record?period=daily');
    const html = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const rows = doc.querySelectorAll('tbody tr');
    
    const tbody = document.getElementById('recentActivity');
    tbody.innerHTML = '';
    
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No activity today</td></tr>';
      return;
    }
    
    // Show only first 5 records
    Array.from(rows).slice(0, 5).forEach(row => {
      const cells = row.querySelectorAll('td');
      if (cells.length >= 4) {
        const date = cells[3].textContent.trim();
        
        const newRow = document.createElement('tr');
        newRow.innerHTML = `
          <td>${cells[0].textContent}</td>
          <td><i class="fas fa-user-circle text-primary me-2"></i>${cells[2].textContent}</td>
          <td><i class="fas fa-calendar text-success me-2"></i>${date}</td>
        `;
        tbody.appendChild(newRow);
      }
    });
  } catch (e) {
    console.error('Failed to fetch recent activity:', e);
    document.getElementById('recentActivity').innerHTML = 
      '<tr><td colspan="3" class="text-center text-danger">Failed to load activity</td></tr>';
  }
}

// Training functionality
document.addEventListener("DOMContentLoaded", () => {
  const trainBtn = document.getElementById("trainBtn");
  const trainProgress = document.getElementById("trainProgress");
  const trainMsg = document.getElementById("trainMsg");

  async function pollStatus() {
    try {
      const res = await fetch("/train_status");
      const data = await res.json();
      trainProgress.style.width = data.progress + "%";
      trainProgress.textContent = data.progress + "%";
      trainMsg.innerHTML = `<i class="fas fa-info-circle me-1"></i>${data.message || ""}`;
      return data;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  trainBtn.addEventListener("click", async () => {
    trainBtn.disabled = true;
    trainBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Starting...';
    
    try {
      const start = await fetch("/train_model");
      if (!start.ok && start.status !== 202) {
        showToast("Failed to start training", "error");
        trainBtn.disabled = false;
        trainBtn.innerHTML = '<i class="fas fa-play me-1"></i>Start';
        return;
      }
      
      showToast("Training started successfully", "success");
      trainMsg.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Training in progress...';
      
      const interval = setInterval(async () => {
        const status = await pollStatus();
        if (status && status.progress >= 100) {
          clearInterval(interval);
          trainBtn.disabled = false;
          trainBtn.innerHTML = '<i class="fas fa-play me-1"></i>Start';
          showToast("Training completed successfully!", "success");
        }
      }, 1500);
    } catch (e) {
      showToast("Error starting training", "error");
      trainBtn.disabled = false;
      trainBtn.innerHTML = '<i class="fas fa-play me-1"></i>Start';
    }
  });

  // Chart setup
  let chart = null;
  async function updateChart() {
    try {
      const res = await fetch("/attendance_stats");
      const data = await res.json();
      const ctx = document.getElementById("attendanceChart").getContext("2d");
      
      if (!chart) {
        chart = new Chart(ctx, {
          type: "line",
          data: {
            labels: data.dates,
            datasets: [{
              label: "Unique Students",
              data: data.counts,
              backgroundColor: "rgba(59, 130, 246, 0.1)",
              borderColor: "rgba(59, 130, 246, 1)",
              borderWidth: 3,
              fill: true,
              tension: 0.4,
              pointRadius: 5,
              pointHoverRadius: 7,
              pointBackgroundColor: "rgba(59, 130, 246, 1)",
              pointBorderColor: "#fff",
              pointBorderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'top',
                labels: {
                  font: { size: 14, weight: 'bold' },
                  padding: 15
                }
              },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 12,
                titleFont: { size: 14 },
                bodyFont: { size: 13 },
                cornerRadius: 8
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  stepSize: 1,
                  font: { size: 12 }
                },
                grid: {
                  color: 'rgba(0, 0, 0, 0.05)'
                }
              },
              x: {
                ticks: {
                  font: { size: 11 }
                },
                grid: {
                  display: false
                }
              }
            }
          }
        });
      } else {
        chart.data.labels = data.dates;
        chart.data.datasets[0].data = data.counts;
        chart.update();
      }
    } catch (e) {
      console.error('Failed to update chart:', e);
    }
  }

  // Initial load
  updateDashboardStats();
  updateRecentActivity();
  updateChart();
  pollStatus();

  // Auto-refresh every 30 seconds
  setInterval(() => {
    updateDashboardStats();
    updateRecentActivity();
    updateChart();
  }, 30000);
});
