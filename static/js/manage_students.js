// manage_students.js

let allStudents = [];
let editModal, detailsModal;

// Toast notification
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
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

// Load students
async function loadStudents() {
  try {
    const res = await fetch('/students');
    const data = await res.json();
    allStudents = data.students;
    
    // Populate class filter
    const classes = [...new Set(allStudents.map(s => s.class).filter(c => c))];
    const classFilter = document.getElementById('classFilter');
    classFilter.innerHTML = '<option value="">All Classes</option>';
    classes.forEach(c => {
      classFilter.innerHTML += `<option value="${c}">${c}</option>`;
    });
    
    displayStudents(allStudents);
  } catch (e) {
    showToast('Failed to load students', 'error');
    console.error(e);
  }
}

// Display students in table
function displayStudents(students) {
  const tbody = document.getElementById('studentsTableBody');
  document.getElementById('studentCount').textContent = students.length;
  
  if (students.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No students found</td></tr>';
    return;
  }
  
  tbody.innerHTML = students.map(s => `
    <tr class="fade-in">
      <td>${s.id}</td>
      <td><i class="fas fa-user-circle text-primary me-2"></i>${s.name}</td>
      <td>${s.roll || '-'}</td>
      <td>${s.class || '-'}</td>
      <td>${s.section || '-'}</td>
      <td>${s.parent_phone || '-'}</td>
      <td>
        <button class="btn btn-sm btn-info" onclick="viewDetails(${s.id})" title="View Details">
          <i class="fas fa-eye"></i>
        </button>
        <button class="btn btn-sm btn-warning" onclick="editStudent(${s.id})" title="Edit">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="deleteStudent(${s.id}, '${s.name}')" title="Delete">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

// Search and filter
document.addEventListener('DOMContentLoaded', () => {
  editModal = new bootstrap.Modal(document.getElementById('editModal'));
  detailsModal = new bootstrap.Modal(document.getElementById('detailsModal'));
  
  loadStudents();
  
  const searchInput = document.getElementById('searchInput');
  const classFilter = document.getElementById('classFilter');
  
  searchInput.addEventListener('input', filterStudents);
  classFilter.addEventListener('change', filterStudents);
});

function filterStudents() {
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const classFilter = document.getElementById('classFilter').value;
  
  let filtered = allStudents;
  
  if (searchTerm) {
    filtered = filtered.filter(s => 
      s.name.toLowerCase().includes(searchTerm) ||
      (s.roll && s.roll.toLowerCase().includes(searchTerm)) ||
      (s.class && s.class.toLowerCase().includes(searchTerm))
    );
  }
  
  if (classFilter) {
    filtered = filtered.filter(s => s.class === classFilter);
  }
  
  displayStudents(filtered);
}

// Edit student
function editStudent(id) {
  const student = allStudents.find(s => s.id === id);
  if (!student) return;
  
  document.getElementById('editStudentId').value = student.id;
  document.getElementById('editName').value = student.name;
  document.getElementById('editRoll').value = student.roll || '';
  document.getElementById('editRegNo').value = student.reg_no || '';
  document.getElementById('editClass').value = student.class || '';
  document.getElementById('editSection').value = student.section || '';
  document.getElementById('editPhone').value = student.parent_phone || '';
  
  editModal.show();
}

// Save student
async function saveStudent() {
  const id = document.getElementById('editStudentId').value;
  const data = {
    name: document.getElementById('editName').value,
    roll: document.getElementById('editRoll').value,
    reg_no: document.getElementById('editRegNo').value,
    class: document.getElementById('editClass').value,
    section: document.getElementById('editSection').value,
    parent_phone: document.getElementById('editPhone').value
  };
  
  try {
    const res = await fetch(`/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (res.ok) {
      showToast('Student updated successfully', 'success');
      editModal.hide();
      loadStudents();
    } else {
      showToast('Failed to update student', 'error');
    }
  } catch (e) {
    showToast('Error updating student', 'error');
    console.error(e);
  }
}

// View details
async function viewDetails(id) {
  const detailsDiv = document.getElementById('studentDetails');
  detailsDiv.innerHTML = '<div class="spinner mx-auto my-3"></div>';
  detailsModal.show();
  
  try {
    const res = await fetch(`/students/${id}`);
    const student = await res.json();
    
    const attendanceCount = student.attendance_history.length;
    const recentAttendance = student.attendance_history.slice(0, 10);
    
    detailsDiv.innerHTML = `
      <div class="row">
        <div class="col-md-6">
          <h6 class="text-primary"><i class="fas fa-info-circle me-2"></i>Personal Information</h6>
          <table class="table table-sm">
            <tr><td><strong>Name:</strong></td><td>${student.name}</td></tr>
            <tr><td><strong>Roll:</strong></td><td>${student.roll || '-'}</td></tr>
            <tr><td><strong>Reg No:</strong></td><td>${student.reg_no || '-'}</td></tr>
            <tr><td><strong>Class:</strong></td><td>${student.class || '-'}</td></tr>
            <tr><td><strong>Section:</strong></td><td>${student.section || '-'}</td></tr>
            <tr><td><strong>Parent Phone:</strong></td><td>${student.parent_phone || '-'}</td></tr>
            <tr><td><strong>Created:</strong></td><td>${new Date(student.created_at).toLocaleDateString()}</td></tr>
          </table>
        </div>
        <div class="col-md-6">
          <h6 class="text-success"><i class="fas fa-chart-bar me-2"></i>Attendance Stats</h6>
          <div class="stat-card mb-3">
            <div class="stat-value">${attendanceCount}</div>
            <div class="stat-label">Total Attendance</div>
          </div>
          <h6 class="mt-3">Recent Attendance</h6>
          <div class="list-group" style="max-height: 200px; overflow-y: auto;">
            ${recentAttendance.length > 0 ? recentAttendance.map(date => `
              <div class="list-group-item">
                <i class="fas fa-check-circle text-success me-2"></i>
                ${date}
              </div>
            `).join('') : '<div class="text-muted">No attendance records</div>'}
          </div>
        </div>
      </div>
    `;
  } catch (e) {
    detailsDiv.innerHTML = '<div class="alert alert-danger">Failed to load details</div>';
    console.error(e);
  }
}

// Delete student
async function deleteStudent(id, name) {
  if (!confirm(`Are you sure you want to delete ${name}? This will also delete all their attendance records and face data.`)) {
    return;
  }
  
  try {
    const res = await fetch(`/students/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Student deleted successfully', 'success');
      loadStudents();
    } else {
      showToast('Failed to delete student', 'error');
    }
  } catch (e) {
    showToast('Error deleting student', 'error');
    console.error(e);
  }
}
