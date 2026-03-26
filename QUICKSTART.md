# Appointment Booking Workflow

## Quick Start Guide

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Start Backend Server
```bash
npm start
# or for development with auto-reload
npm run dev
```
Server runs on: http://localhost:3000

### 3. Open Frontend
Open `frontend/index.html` in your web browser or serve it:
```bash
cd frontend
# Using Python
python -m http.server 8000

# Or using Node.js
npx http-server
```

### 4. Book an Appointment
1. Click "Book Appointment" button
2. Fill in patient details
3. Select appointment date/time
4. Choose department
5. Submit form
6. View scheduled appointment in the list

## API Testing

### Test Backend Health
```bash
curl http://localhost:3000/api/health
```

### Create Test Appointment
```bash
curl -X POST http://localhost:3000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "patientName": "John Doe",
    "email": "john@example.com",
    "phone": "1234567890",
    "appointmentDate": "2024-04-15",
    "appointmentTime": "10:00",
    "department": "General",
    "notes": "Test appointment"
  }'
```

### Get All Appointments
```bash
curl http://localhost:3000/api/appointments
```

### Get Statistics
```bash
curl http://localhost:3000/api/statistics
```

## Development Notes

- Backend uses in-memory storage (data resets on server restart)
- Frontend connects to backend at http://localhost:3000
- All form inputs are validated both client-side and server-side
- CORS is enabled for local development

## Common Issues & Solutions

### Issue: "Connection refused"
- **Solution**: Ensure backend is running (`npm start`)

### Issue: "Failed to fetch"
- **Solution**: Check API_BASE_URL in script.js matches backend port

### Issue: "Port 3000 already in use"
- **Solution**: Change PORT in .env file or kill process on port 3000

### Issue: "Module not found"
- **Solution**: Run `npm install` in backend directory

---

Ready to start? Begin with step 1 above!
