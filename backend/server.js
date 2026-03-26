const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const AI_MODEL = process.env.AI_MODEL || 'heuristic-v1';

const DEPARTMENTS = ['General', 'Cardiology', 'Dentistry', 'Orthopedics', 'Ophthalmology'];
const WORKING_HOURS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

app.use(cors());
app.use(express.json({ limit: '1mb' }));

let appointments = [];
let appointmentIdCounter = 1;

function toIntId(id) {
    return Number.parseInt(id, 10);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
    return /^[0-9]{10,}$/.test(String(phone || '').replace(/[^\d]/g, ''));
}

function parseAppointmentDateTime(date, time) {
    return new Date(`${date}T${time}:00`);
}

function isFutureAppointment(date, time) {
    const dt = parseAppointmentDateTime(date, time);
    return !Number.isNaN(dt.getTime()) && dt > new Date();
}

function normalizeAppointmentInput(payload) {
    return {
        patientName: String(payload.patientName || '').trim(),
        email: String(payload.email || '').trim(),
        phone: String(payload.phone || '').trim(),
        appointmentDate: String(payload.appointmentDate || '').trim(),
        appointmentTime: String(payload.appointmentTime || '').trim(),
        department: String(payload.department || '').trim(),
        notes: String(payload.notes || '').trim()
    };
}

function validateAppointmentInput(input, { partial = false } = {}) {
    const required = ['patientName', 'email', 'phone', 'appointmentDate', 'appointmentTime', 'department'];
    const errors = [];

    if (!partial) {
        required.forEach((field) => {
            if (!input[field]) {
                errors.push(`${field} is required`);
            }
        });
    }

    if (input.email && !isValidEmail(input.email)) {
        errors.push('Invalid email format');
    }

    if (input.phone && !isValidPhone(input.phone)) {
        errors.push('Invalid phone number format');
    }

    if (input.department && !DEPARTMENTS.includes(input.department)) {
        errors.push(`department must be one of: ${DEPARTMENTS.join(', ')}`);
    }

    if (input.appointmentDate && input.appointmentTime && !isFutureAppointment(input.appointmentDate, input.appointmentTime)) {
        errors.push('Appointment date must be in the future');
    }

    return errors;
}

function hasConflict(candidate, excludeId) {
    return appointments.some((apt) =>
        apt.id !== excludeId
        && apt.appointmentDate === candidate.appointmentDate
        && apt.appointmentTime === candidate.appointmentTime
        && apt.department === candidate.department
    );
}

function heuristicAiRecommendation({ department, appointmentDate, notes }) {
    const lower = String(notes || '').toLowerCase();
    const urgencyKeywords = ['pain', 'urgent', 'bleeding', 'severe', 'chest', 'emergency'];
    const cautionKeywords = ['fever', 'infection', 'dizzy', 'weakness'];

    let urgencyScore = 20;
    urgencyKeywords.forEach((k) => {
        if (lower.includes(k)) urgencyScore += 15;
    });
    cautionKeywords.forEach((k) => {
        if (lower.includes(k)) urgencyScore += 8;
    });
    urgencyScore = Math.min(95, urgencyScore);

    const bookedSlots = appointments
        .filter((apt) => apt.appointmentDate === appointmentDate && apt.department === department)
        .map((apt) => apt.appointmentTime);
    const availableSlots = WORKING_HOURS.filter((slot) => !bookedSlots.includes(slot));

    const recommendedTime = urgencyScore >= 55 ? (availableSlots[0] || null) : (availableSlots[Math.min(3, availableSlots.length - 1)] || availableSlots[0] || null);

    const prepTips = [
        'Carry previous prescriptions and reports.',
        'Arrive at least 10 minutes early.',
        'Bring a list of current medications.'
    ];

    return {
        model: 'heuristic-v1',
        urgencyScore,
        recommendedTime,
        confidence: recommendedTime ? 0.82 : 0.3,
        rationale: recommendedTime
            ? `Based on symptoms and slot availability, ${recommendedTime} is the best fit.`
            : 'No available slots for the selected date and department.',
        prepTips,
        availableSlots
    };
}

app.get('/api/appointments', (req, res) => {
    res.json(appointments);
});

app.get('/api/appointments/:id', (req, res) => {
    const appointment = appointments.find((apt) => apt.id === toIntId(req.params.id));
    if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
    }
    return res.json(appointment);
});

app.post('/api/appointments', (req, res) => {
    const input = normalizeAppointmentInput(req.body || {});
    const errors = validateAppointmentInput(input);

    if (errors.length > 0) {
        return res.status(400).json({ message: 'Validation failed', errors });
    }

    if (hasConflict(input)) {
        return res.status(400).json({ message: 'This time slot is already booked' });
    }

    const newAppointment = {
        id: appointmentIdCounter++,
        ...input,
        createdAt: new Date().toISOString(),
        status: 'scheduled'
    };

    appointments.push(newAppointment);
    return res.status(201).json({ message: 'Appointment created successfully', appointment: newAppointment });
});

app.put('/api/appointments/:id', (req, res) => {
    const id = toIntId(req.params.id);
    const appointment = appointments.find((apt) => apt.id === id);

    if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
    }

    const updates = normalizeAppointmentInput({ ...appointment, ...req.body });
    const errors = validateAppointmentInput(updates);

    if (errors.length > 0) {
        return res.status(400).json({ message: 'Validation failed', errors });
    }

    if (hasConflict(updates, id)) {
        return res.status(400).json({ message: 'This time slot is already booked' });
    }

    Object.assign(appointment, updates, { updatedAt: new Date().toISOString() });
    return res.json({ message: 'Appointment updated successfully', appointment });
});

app.delete('/api/appointments/:id', (req, res) => {
    const id = toIntId(req.params.id);
    const index = appointments.findIndex((apt) => apt.id === id);

    if (index === -1) {
        return res.status(404).json({ message: 'Appointment not found' });
    }

    const [deletedAppointment] = appointments.splice(index, 1);
    return res.json({ message: 'Appointment deleted successfully', appointment: deletedAppointment });
});

app.get('/api/available-slots/:date/:department', (req, res) => {
    const { date, department } = req.params;
    const bookedSlots = appointments
        .filter((apt) => apt.appointmentDate === date && apt.department === department)
        .map((apt) => apt.appointmentTime);

    const availableSlots = WORKING_HOURS.filter((slot) => !bookedSlots.includes(slot));
    return res.json({ date, department, availableSlots });
});

app.post('/api/ai/recommendation', async (req, res) => {
    const payload = req.body || {};
    const department = String(payload.department || '').trim();
    const appointmentDate = String(payload.appointmentDate || '').trim();
    const notes = String(payload.notes || '').trim();

    if (!department || !appointmentDate) {
        return res.status(400).json({ message: 'department and appointmentDate are required' });
    }

    if (!DEPARTMENTS.includes(department)) {
        return res.status(400).json({ message: `department must be one of: ${DEPARTMENTS.join(', ')}` });
    }

    const aiResult = heuristicAiRecommendation({ department, appointmentDate, notes });

    return res.json({
        message: 'Recommendation generated',
        recommendation: aiResult,
        aiEngine: 'heuristic-only',
        configuredModel: AI_MODEL
    });
});

app.get('/api/statistics', (req, res) => {
    const stats = {
        totalAppointments: appointments.length,
        appointmentsByDepartment: {},
        upcomingAppointments: 0,
        pastAppointments: 0
    };

    const now = new Date();
    appointments.forEach((apt) => {
        stats.appointmentsByDepartment[apt.department] = (stats.appointmentsByDepartment[apt.department] || 0) + 1;
        const appointmentDateTime = parseAppointmentDateTime(apt.appointmentDate, apt.appointmentTime);
        if (appointmentDateTime >= now) {
            stats.upcomingAppointments += 1;
        } else {
            stats.pastAppointments += 1;
        }
    });

    return res.json(stats);
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running', aiModel: AI_MODEL });
});

app.use((req, res) => {
    res.status(404).json({ message: 'Endpoint not found' });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`API Base URL: http://localhost:${PORT}/api`);
    console.log(`AI model configured: ${AI_MODEL}`);
});
