# MPSC Exam Portal - AI-Proctored Examination System

A full-stack web application for MPSC (Maharashtra Public Service Commission) exam preparation with AI-powered proctoring.

## Features

### For Students
- 📝 **Practice Tests** - Take tests in General Studies and CSAT sections
- ⏱️ **Timed Tests** - Configurable duration (30, 60, 90, 120 minutes)
- 🎯 **Question Bank** - Large database of exam questions
- 📊 **Performance Analytics** - Detailed score analysis with charts
- 🔄 **Test History** - Track all your previous attempts

### For Admins
- 📚 **Question Management** - Add, edit, delete questions
- 👥 **Student Monitoring** - View student performance
- 📈 **Dashboard Analytics** - Comprehensive statistics
- 📄 **PDF Upload** - Upload question papers (future feature)

### AI Proctoring
- 📹 **Webcam Monitoring** - Real-time camera feed
- 🔊 **Audio Detection** - Microphone monitoring
- ⚠️ **Violation Detection** - Tab switching, copy-paste prevention
- 🚫 **Auto-termination** - Exam terminated after 3 major violations

## Tech Stack

### Frontend
- React 18
- React Router DOM 6
- TailwindCSS 3
- Recharts (for analytics)
- Lucide React (icons)
- React Webcam

### Backend
- Node.js + Express
- MySQL/MariaDB
- JWT Authentication
- Bcrypt (password hashing)
- Nodemailer (email OTP)
- Express Validator

## Project Structure

```
exam web app/
├── src/                    # React Frontend
│   ├── components/         # Reusable components
│   ├── context/           # React context (Auth)
│   ├── pages/             # Page components
│   ├── services/          # API service
│   └── utils/             # Helper functions
│
├── backend/               # Node.js Backend
│   ├── config/            # Database config
│   ├── controllers/       # Route controllers
│   ├── middleware/        # Auth & validation
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   └── services/          # Email service
│
└── database/              # SQL schemas
```

## Setup Instructions

### Prerequisites
- Node.js 16+ and npm
- MySQL/MariaDB database
- Gmail account for email OTP (with App Password)

### 1. Clone and Install

```bash
# Install frontend dependencies
cd "exam web app"
npm install

# Install backend dependencies
cd backend
npm install
```

### 2. Database Setup

```bash
# Login to MySQL
mysql -u root -p

# Run the schema file
source database/schema.sql

# (Optional) Add sample questions
source database/sample_questions.sql
```

### 3. Configure Environment

Edit `backend/.env`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=mpsc_exam_system
JWT_SECRET=your_strong_secret_key_here
PORT=5000

# Email Configuration (Gmail)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_gmail_app_password
EMAIL_FROM=your_email@gmail.com
```

### 4. Gmail App Password Setup

1. Enable 2-Factor Authentication on your Gmail account
2. Go to Google Account → Security → App passwords
3. Generate a new app password for "Mail"
4. Use this password in `EMAIL_PASSWORD`

### 5. Start the Application

```bash
# Terminal 1 - Start Backend
cd backend
npm run dev

# Terminal 2 - Start Frontend
cd "exam web app"
npm start
```

### 6. Access the Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000/api
- **Health Check:** http://localhost:5000/api/health

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@mpsc.gov.in | password123 |
| Student | Register new account | - |

## API Endpoints

See [API_DOCS.md](backend/API_DOCS.md) for complete API documentation.

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET | /api/questions | Get all questions |
| POST | /api/test/session | Create test session |
| POST | /api/test/submit | Submit test |
| GET | /api/admin/dashboard | Admin statistics |

## Usage Guide

### Taking a Test (Student)

1. Login or Register as a student
2. Go to Dashboard → "Start New Test"
3. Configure test settings:
   - Section (General Studies / CSAT)
   - Duration (30-120 minutes)
   - Number of questions
   - Negative marking (optional)
4. Read instructions and start test
5. Answer questions using the navigation
6. Submit when finished or time runs out
7. View detailed results with answer review

### Managing Questions (Admin)

1. Login as admin
2. Go to Admin Dashboard → Questions tab
3. Use "Add Question" to create new questions
4. Filter by section or search
5. Edit or delete existing questions

## Troubleshooting

### Database Connection Error
- Ensure MySQL is running
- Check credentials in `.env`
- Verify database `mpsc_exam_system` exists

### Email Not Sending
- Verify Gmail App Password is correct
- Check if 2FA is enabled on Gmail
- Look for errors in backend console

### CORS Errors
- Backend is configured to allow all origins
- Ensure backend is running on port 5000

### Webcam Not Working
- Allow camera permissions in browser
- Use HTTPS in production

## Future Enhancements

- [ ] PDF question paper upload with AI extraction
- [ ] Advanced analytics and reporting
- [ ] Question tagging and categorization
- [ ] Leaderboards and rankings
- [ ] Real AI-based face detection
- [ ] Audio analysis for proctoring

## License

This project is for educational purposes.

## Support

For issues or questions, please create a GitHub issue.
