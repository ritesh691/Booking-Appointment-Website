# Patient Appointment Scheduling System

A full-stack web application for managing patient appointments using HTML, CSS, JavaScript for the frontend and Node.js/Express for the backend.

## Project Structure

```
Hackwats/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
└── backend/
    ├── server.js
    ├── package.json
    └── .env
```

## Features

- **Patient Appointment Booking**: Users can schedule appointments with patient details
- **Department Selection**: Multiple departments available (General, Cardiology, Dentistry, Orthopedics, Ophthalmology)
- **Appointment Management**: View, edit, and delete appointments
- **Available Slots**: Check available time slots for each department
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Form Validation**: Email, phone number, and date/time validation
- **Conflict Detection**: Prevents double-booking of time slots
- **Statistics**: View appointment statistics by department

## Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)
- A modern web browser

## Installation

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Ensure `.env` file is configured (default PORT=3000)

### Frontend Setup

The frontend is ready to use - just open `frontend/index.html` in a web browser.

## Running the Application

### Start the Backend Server

From the `backend` directory:

```bash
# Production mode
npm start

# Development mode (with auto-reload)
npm run dev
```

The server will start on `http://localhost:3000`

### Open the Frontend

1. Open `frontend/index.html` in your web browser
2. Or use a local server:
   ```bash
   # Using Python 3
   python -m http.server 8000 --directory frontend
   
   # Using Node.js
   npx http-server frontend
   ```

Then navigate to `http://localhost:8000` (or the port shown)

## API Endpoints

### Appointments

- **GET** `/api/appointments` - Get all appointments
- **GET** `/api/appointments/:id` - Get specific appointment
- **POST** `/api/appointments` - Create new appointment
- **PUT** `/api/appointments/:id` - Update appointment
- **DELETE** `/api/appointments/:id` - Delete appointment

### Additional Endpoints

- **GET** `/api/available-slots/:date/:department` - Get available time slots
- **GET** `/api/statistics` - Get appointment statistics
- **GET** `/api/health` - Health check

## Request/Response Examples

### Create Appointment

**Request:**
```json
{
  "patientName": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890",
  "appointmentDate": "2024-04-15",
  "appointmentTime": "10:00",
  "department": "General",
  "notes": "Follow-up checkup"
}
```

**Response:**
```json
{
  "message": "Appointment created successfully",
  "appointment": {
    "id": 1,
    "patientName": "John Doe",
    "email": "john@example.com",
    "phone": "1234567890",
    "appointmentDate": "2024-04-15",
    "appointmentTime": "10:00",
    "department": "General",
    "notes": "Follow-up checkup",
    "createdAt": "2024-03-25T12:00:00.000Z"
  }
}
```

## Validation Rules

- **Patient Name**: Required, string
- **Email**: Required, valid email format
- **Phone**: Required, minimum 10 digits
- **Appointment Date**: Required, must be in the future
- **Appointment Time**: Required, 24-hour format (HH:MM)
- **Department**: Required, must be from available options
- **Notes**: Optional, string

## Available Time Slots

Working hours: 9:00 AM to 4:30 PM
- Morning shifts: 09:00 - 11:30 (30-minute intervals)
- Afternoon shifts: 14:00 - 16:30 (30-minute intervals)

## Browser Compatibility

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Technologies Used

### Frontend
- HTML5
- CSS3 (with CSS Grid and Flexbox)
- JavaScript (ES6+)
- Fetch API

### Backend
- Node.js
- Express.js
- CORS
- dotenv

## Future Enhancements

- Database integration (MongoDB, PostgreSQL)
- User authentication and authorization
- Email notifications
- SMS reminders
- Doctor/staff management
- Patient medical history
- Appointment rescheduling
- Payment integration
- Advanced search and filtering
- Admin dashboard

## Troubleshooting

### Backend won't start
- Check if port 3000 is available
- Ensure Node.js is installed: `node -v`
- Check .env file configuration
- Install dependencies: `npm install`

### Frontend can't connect to backend
- Ensure backend is running on port 3000
- Check browser console for CORS errors
- Verify API_BASE_URL in script.js matches backend URL

### Appointments not saving
- Check backend console for error messages
- Verify form validation (email format, date/time format)
- Check browser network tab in DevTools

## License

MIT

## Support

For support, contact: support@appointmentscheduler.com

---

**Version**: 1.0.0  
**Last Updated**: March 2024
