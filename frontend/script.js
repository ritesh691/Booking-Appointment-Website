const API_BASE_URL = resolveApiBaseUrl();

const appointmentForm = document.getElementById('appointmentForm');
const appointmentsList = document.getElementById('appointmentsList');
const aiSuggestBtn = document.getElementById('aiSuggestBtn');
const aiSuggestion = document.getElementById('aiSuggestion');

function resolveApiBaseUrl() {
    const configured = window.localStorage.getItem('apiBaseUrl');
    if (configured) {
        return configured.replace(/\/$/, '');
    }

    if (window.location.protocol === 'file:') {
        return 'http://localhost:3000/api';
    }

    return `${window.location.origin}/api`;
}

function getFallbackApiBaseUrl() {
    if (API_BASE_URL.includes('localhost:3000')) {
        return API_BASE_URL.replace('localhost:3000', 'localhost:5000');
    }

    if (API_BASE_URL.includes('localhost:5000')) {
        return API_BASE_URL.replace('localhost:5000', 'localhost:3000');
    }

    return null;
}

async function apiRequest(path, options) {
    const primaryUrl = `${API_BASE_URL}${path}`;

    try {
        return await fetch(primaryUrl, options);
    } catch (primaryError) {
        const fallbackBase = getFallbackApiBaseUrl();
        if (!fallbackBase) {
            throw primaryError;
        }

        const fallbackUrl = `${fallbackBase}${path}`;
        return fetch(fallbackUrl, options);
    }
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', () => {
    setupDateConstraints();
    loadAppointments();
    setupFormSubmit();
    setupAiSuggest();
});

function setupDateConstraints() {
    const dateInput = document.getElementById('appointmentDate');
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
}

function collectFormData() {
    return {
        patientName: document.getElementById('patientName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        appointmentDate: document.getElementById('appointmentDate').value,
        appointmentTime: document.getElementById('appointmentTime').value,
        department: document.getElementById('department').value,
        notes: document.getElementById('notes').value.trim()
    };
}

function validateFormData(formData) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10,}$/;

    if (!formData.patientName || !formData.email || !formData.phone || !formData.appointmentDate || !formData.appointmentTime || !formData.department) {
        return 'Please fill in all required fields.';
    }
    if (!emailRegex.test(formData.email)) {
        return 'Please enter a valid email address.';
    }
    if (!phoneRegex.test(formData.phone.replace(/[^\d]/g, ''))) {
        return 'Please enter a valid phone number with at least 10 digits.';
    }

    const selected = new Date(`${formData.appointmentDate}T${formData.appointmentTime}:00`);
    if (selected <= new Date()) {
        return 'Appointment date and time must be in the future.';
    }

    return null;
}

function setupFormSubmit() {
    appointmentForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = collectFormData();
        const validationError = validateFormData(formData);
        if (validationError) {
            showNotification(validationError, 'error');
            return;
        }

        try {
            const response = await apiRequest('/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            if (response.ok) {
                showNotification('Appointment scheduled successfully!', 'success');
                appointmentForm.reset();
                aiSuggestion.classList.add('hidden');
                setupDateConstraints();
                loadAppointments();
            } else {
                const errorText = data.errors ? data.errors.join(', ') : (data.message || 'Error scheduling appointment');
                showNotification(errorText, 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            showNotification('Error connecting to server', 'error');
        }
    });
}

function setupAiSuggest() {
    aiSuggestBtn.addEventListener('click', async () => {
        const department = document.getElementById('department').value;
        const appointmentDate = document.getElementById('appointmentDate').value;
        const notes = document.getElementById('notes').value.trim();

        if (!department || !appointmentDate) {
            showNotification('Select department and appointment date before asking AI.', 'error');
            return;
        }

        aiSuggestBtn.disabled = true;
        aiSuggestBtn.textContent = 'Analyzing...';

        try {
            const response = await apiRequest('/ai/recommendation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ department, appointmentDate, notes })
            });

            const data = await response.json();
            if (!response.ok) {
                showNotification(data.message || 'Could not get AI recommendation.', 'error');
                return;
            }

            renderAiSuggestion(data.recommendation, data.aiEngine);
        } catch (error) {
            console.error('AI suggestion error:', error);
            showNotification('AI service unavailable. Try again in a moment.', 'error');
        } finally {
            aiSuggestBtn.disabled = false;
            aiSuggestBtn.textContent = 'Get AI Recommendation';
        }
    });
}

function renderAiSuggestion(recommendation, aiEngine) {
    const tips = (recommendation.prepTips || []).map((tip) => `<li>${escapeHtml(tip)}</li>`).join('');
    aiSuggestion.innerHTML = `
        <p><strong>Engine:</strong> ${escapeHtml(aiEngine)}</p>
        <p><strong>Urgency Score:</strong> ${escapeHtml(recommendation.urgencyScore)}</p>
        <p><strong>Confidence:</strong> ${escapeHtml(Math.round((recommendation.confidence || 0) * 100))}%</p>
        <p><strong>Recommended Time:</strong> ${escapeHtml(recommendation.recommendedTime || 'No slot available')}</p>
        <p><strong>Why:</strong> ${escapeHtml(recommendation.rationale || '')}</p>
        <p><strong>Preparation Tips:</strong></p>
        <ul>${tips}</ul>
    `;
    aiSuggestion.classList.remove('hidden');

    if (recommendation.recommendedTime) {
        document.getElementById('appointmentTime').value = recommendation.recommendedTime;
        showNotification(`AI selected ${recommendation.recommendedTime}. Review and submit.`, 'success');
    }
}

async function loadAppointments() {
    try {
        const response = await apiRequest('/appointments');
        if (!response.ok) {
            throw new Error(`Unable to load appointments (${response.status})`);
        }

        const appointments = await response.json();
        if (!Array.isArray(appointments)) {
            throw new Error('Invalid appointments response format');
        }

        if (!appointments.length) {
            appointmentsList.innerHTML = '<p class="empty-message">No appointments scheduled yet</p>';
            return;
        }

        appointmentsList.innerHTML = appointments.map((apt) => `
            <div class="appointment-card">
                <h3>${escapeHtml(apt.patientName)}</h3>
                <p><strong>Department:</strong> ${escapeHtml(apt.department)}</p>
                <p><strong>Date:</strong> ${escapeHtml(formatDate(apt.appointmentDate))}</p>
                <p><strong>Time:</strong> ${escapeHtml(apt.appointmentTime)}</p>
                <p><strong>Email:</strong> ${escapeHtml(apt.email)}</p>
                <p><strong>Phone:</strong> ${escapeHtml(apt.phone)}</p>
                ${apt.notes ? `<p><strong>Notes:</strong> ${escapeHtml(apt.notes)}</p>` : ''}
                <div class="card-actions">
                    <button class="btn btn-danger" onclick="deleteAppointment('${apt.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading appointments:', error);
        appointmentsList.innerHTML = '<p class="empty-message">Error loading appointments. Make sure backend server is running.</p>';
    }
}

async function deleteAppointment(appointmentId) {
    if (!confirm('Are you sure you want to delete this appointment?')) {
        return;
    }

    try {
        const response = await apiRequest(`/appointments/${appointmentId}`, {
            method: 'DELETE'
        });

        const data = await response.json();
        if (response.ok) {
            showNotification('Appointment deleted successfully!', 'success');
            loadAppointments();
        } else {
            showNotification(data.message || 'Error deleting appointment', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('Error connecting to server', 'error');
    }
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function navigateToAppointments() {
    document.getElementById('appointments').scrollIntoView({ behavior: 'smooth' });
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: ${type === 'success' ? '#28a745' : '#dc3545'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 5px;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);

document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.nav-link').forEach((l) => l.classList.remove('active'));
        link.classList.add('active');
        const sectionId = link.getAttribute('href').substring(1);
        const section = document.getElementById(sectionId);
        if (section) {
            section.scrollIntoView({ behavior: 'smooth' });
        }
    });
});
