const API_BASE_URL = 'http://localhost:5000/api/complaints';

document.addEventListener('DOMContentLoaded', () => {
  const complaintForm = document.getElementById('complaintForm');
  const searchInput = document.getElementById('searchInput');
  const filterCategory = document.getElementById('filterCategory');
  const filterStatus = document.getElementById('filterStatus');
  const cancelEditBtn = document.getElementById('cancelEditBtn');

  // Load complaints initially
  fetchComplaints();

  // Event Listeners
  complaintForm.addEventListener('submit', handleFormSubmit);
  searchInput.addEventListener('input', fetchComplaints);
  filterCategory.addEventListener('change', fetchComplaints);
  filterStatus.addEventListener('change', fetchComplaints);
  cancelEditBtn.addEventListener('click', resetForm);
});

// Display Alert Feedback
function showAlert(message, isError = false) {
  const alertBox = document.getElementById('alertBox');
  alertBox.className = isError ? 'alert-error' : 'alert-success';
  alertBox.textContent = message;
  alertBox.style.display = 'block';
  setTimeout(() => { alertBox.style.display = 'none'; }, 4000);
}

// Fetch and Render Complaints
async function fetchComplaints() {
  const search = document.getElementById('searchInput').value;
  const category = document.getElementById('filterCategory').value;
  const status = document.getElementById('filterStatus').value;

  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (category) params.append('category', category);
  if (status) params.append('status', status);

  try {
    const response = await fetch(`${API_BASE_URL}?${params.toString()}`);
    const data = await response.json();
    renderComplaintList(data);
  } catch (err) {
    console.error('Fetch error:', err);
    document.getElementById('complaintList').innerHTML = '<p style="color: red; text-align: center;">Unable to load complaints from backend server.</p>';
  }
}

// Render Complaints List into DOM
function renderComplaintList(complaints) {
  const container = document.getElementById('complaintList');
  container.innerHTML = '';

  if (!Array.isArray(complaints) || complaints.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: #64748b; padding: 20px;">No complaints found.</p>';
    return;
  }

  complaints.forEach((c) => {
    const statusClass = `status-${c.status.replace(' ', '-')}`;
    const card = document.createElement('div');
    card.className = 'complaint-card';

    card.innerHTML = `
      <div class="complaint-header">
        <span class="complaint-title">[#${c.id}] ${c.category} - Room ${c.roomNumber}</span>
        <span class="badge ${statusClass}">${c.status}</span>
      </div>
      <div class="meta">
        👤 <strong>${c.residentName}</strong> (${c.contactInfo}) • ⚡ Priority: <strong>${c.priority}</strong> • 📅 ${new Date(c.createdAt).toLocaleDateString()}
      </div>
      <p style="font-size: 0.9rem; margin-bottom: 8px;">${c.description}</p>
      <div class="actions">
        <select onchange="updateStatus(${c.id}, this.value)">
          <option value="" disabled selected>Change Status</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <button onclick="editComplaint(${c.id})">Edit</button>
        <button class="btn-danger" onclick="deleteComplaint(${c.id})">Delete</button>
      </div>
    `;
    container.appendChild(card);
  });
}

// Create or Update Complaint
async function handleFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('complaintId').value;
  const payload = {
    residentName: document.getElementById('residentName').value.trim(),
    roomNumber: document.getElementById('roomNumber').value.trim(),
    contactInfo: document.getElementById('contactInfo').value.trim(),
    category: document.getElementById('category').value,
    priority: document.getElementById('priority').value,
    description: document.getElementById('description').value.trim(),
  };

  const isEdit = Boolean(id);
  const url = isEdit ? `${API_BASE_URL}/${id}` : API_BASE_URL;
  const method = isEdit ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (res.ok) {
      showAlert(data.message || 'Operation successful!');
      resetForm();
      fetchComplaints();
    } else {
      showAlert(data.error || 'Failed to submit complaint.', true);
    }
  } catch (err) {
    showAlert('Server connection error.', true);
  }
}

// Edit Existing Complaint
async function editComplaint(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/${id}`);
    const data = await res.json();

    if (res.ok) {
      document.getElementById('complaintId').value = data.id;
      document.getElementById('residentName').value = data.residentName;
      document.getElementById('roomNumber').value = data.roomNumber;
      document.getElementById('contactInfo').value = data.contactInfo;
      document.getElementById('category').value = data.category;
      document.getElementById('priority').value = data.priority;
      document.getElementById('description').value = data.description;

      document.getElementById('formTitle').textContent = 'Update Complaint #' + data.id;
      document.getElementById('submitBtn').textContent = 'Save Changes';
      document.getElementById('cancelEditBtn').style.display = 'block';
    }
  } catch (err) {
    showAlert('Failed to fetch complaint details.', true);
  }
}

// Update Status
async function updateStatus(id, newStatus) {
  if (!newStatus) return;

  try {
    const res = await fetch(`${API_BASE_URL}/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });

    const data = await res.json();
    if (res.ok) {
      showAlert(data.message);
      fetchComplaints();
    } else {
      showAlert(data.error, true);
    }
  } catch (err) {
    showAlert('Error updating status.', true);
  }
}

// Delete Complaint
async function deleteComplaint(id) {
  if (!confirm('Are you sure you want to delete this complaint?')) return;

  try {
    const res = await fetch(`${API_BASE_URL}/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (res.ok) {
      showAlert(data.message);
      fetchComplaints();
    } else {
      showAlert(data.error, true);
    }
  } catch (err) {
    showAlert('Error deleting complaint.', true);
  }
}

// Reset Form State
function resetForm() {
  document.getElementById('complaintForm').reset();
  document.getElementById('complaintId').value = '';
  document.getElementById('formTitle').textContent = 'Submit a Complaint';
  document.getElementById('submitBtn').textContent = 'Submit Complaint';
  document.getElementById('cancelEditBtn').style.display = 'none';
}