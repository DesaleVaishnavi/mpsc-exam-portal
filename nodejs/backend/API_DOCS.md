# MPSC Exam Portal - Complete API Documentation

## Base URL
```
http://localhost:5000/api
```

---

## Authentication Endpoints

### 1. Register User
**POST** `/auth/register`

Send OTP to email for registration verification.

**Request Body:**
```json
{
  "email": "student@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "student",
  "phone": "9876543210"
}
```

**Response:**
```json
{
  "message": "OTP sent to your email. Please verify to complete registration.",
  "email": "student@example.com"
}
```

### 2. Verify OTP
**POST** `/auth/verify-otp`

**Request Body:**
```json
{
  "email": "student@example.com",
  "otp": "123456"
}
```

**Response:**
```json
{
  "message": "Registration completed successfully. You can now login.",
  "userId": 1
}
```

### 3. Resend OTP
**POST** `/auth/resend-otp`

**Request Body:**
```json
{
  "email": "student@example.com"
}
```

### 4. Login
**POST** `/auth/login`

**Request Body:**
```json
{
  "email": "student@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "student@example.com",
    "role": "student",
    "name": "John Doe",
    "phone": "9876543210",
    "is_verified": true
  }
}
```

### 5. Verify Token
**GET** `/auth/verify-token`

**Headers:**
```
Authorization: Bearer <token>
```

---

## Question Endpoints

### 1. Get All Questions
**GET** `/questions`

**Query Parameters:**
- `section` (optional): `general_studies` | `csat`
- `difficulty` (optional): `easy` | `medium` | `hard`

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 10
}
```

### 2. Get Questions for Test
**GET** `/questions/test` (Requires Auth)

**Query Parameters:**
- `section`: `general_studies` | `csat`
- `count`: number of questions

### 3. Get Question Stats
**GET** `/questions/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 50,
    "bySection": [...],
    "byDifficulty": [...]
  }
}
```

### 4. Create Question (Admin)
**POST** `/questions` (Requires Auth)

**Request Body:**
```json
{
  "question_text": "What is the capital of India?",
  "option_a": "Mumbai",
  "option_b": "New Delhi",
  "option_c": "Kolkata",
  "option_d": "Chennai",
  "correct_answer": "B",
  "section": "general_studies",
  "difficulty": "easy"
}
```

### 5. Create Bulk Questions (Admin)
**POST** `/questions/bulk` (Requires Auth)

**Request Body:**
```json
{
  "questions": [...],
  "pdf_id": 1
}
```

### 6. Update Question (Admin)
**PUT** `/questions/:id` (Requires Auth)

### 7. Delete Question (Admin)
**DELETE** `/questions/:id` (Requires Auth)

---

## Test Endpoints (Requires Auth)

### 1. Create Test Session
**POST** `/test/session`

**Request Body:**
```json
{
  "section": "general_studies",
  "duration_minutes": 30,
  "negative_marking": true,
  "question_count": 10
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sessionId": 1,
    "questions": [...],
    "duration": 30,
    "negativeMarking": true
  }
}
```

### 2. Submit Test
**POST** `/test/submit`

**Request Body:**
```json
{
  "sessionId": 1,
  "answers": [
    {
      "questionId": 1,
      "selectedAnswer": "A",
      "optionIndex": 0,
      "timeSpent": 45
    }
  ],
  "violations": [...]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sessionId": 1,
    "totalScore": 8.5,
    "correctCount": 9,
    "incorrectCount": 1,
    "unansweredCount": 0,
    "totalQuestions": 10,
    "percentage": "90.00"
  }
}
```

### 3. Terminate Test
**POST** `/test/terminate`

**Request Body:**
```json
{
  "sessionId": 1,
  "reason": "Multiple violations detected"
}
```

### 4. Get Test History
**GET** `/test/history`

### 5. Get Test Results
**GET** `/test/results/:sessionId`

### 6. Get Student Stats
**GET** `/test/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalTests": 5,
    "averageScore": "7.50",
    "totalTimeSpent": 150,
    "bestScore": 9,
    "recentTests": [...],
    "sectionPerformance": [...],
    "scoreTrend": [...]
  }
}
```

---

## Admin Endpoints (Requires Auth + Admin Role)

### 1. Get Dashboard Stats
**GET** `/admin/dashboard`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalStudents": 100,
    "totalQuestions": 500,
    "totalTests": 250,
    "averageScore": "7.25",
    "questionsBySection": [...],
    "recentTests": [...],
    "topPerformers": [...],
    "violations": [...]
  }
}
```

### 2. Get All Students
**GET** `/admin/students`

### 3. Get Student Details
**GET** `/admin/students/:id`

### 4. Get All Tests
**GET** `/admin/tests`

**Query Parameters:**
- `status`: `ongoing` | `completed` | `terminated`
- `section`: `general_studies` | `csat`
- `limit`: number

### 5. Save PDF File
**POST** `/admin/pdf`

**Request Body:**
```json
{
  "filename": "MPSC_Paper_2024.pdf",
  "size": "2.5MB"
}
```

### 6. Get PDF Files
**GET** `/admin/pdf`

---

## Error Responses

### Validation Errors (400)
```json
{
  "errors": [
    {
      "msg": "Please provide a valid email",
      "param": "email",
      "location": "body"
    }
  ]
}
```

### Authentication Errors (401)
```json
{
  "error": "Invalid credentials"
}
```

### Forbidden (403)
```json
{
  "error": "Access denied. Admin only."
}
```

### Not Found (404)
```json
{
  "error": "Resource not found"
}
```

### Server Errors (500)
```json
{
  "error": "Something went wrong!"
}
```

---

## Setup Instructions

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Configure environment variables in `.env`:**
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=mpsc_exam_system
JWT_SECRET=your_jwt_secret
PORT=5000
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=your_email@gmail.com
```

3. **Create database and run schema:**
```bash
mysql -u root -p < database/schema.sql
```

4. **Start the server:**
```bash
npm run dev
```

---

## Default Credentials

- **Admin:** `admin@mpsc.gov.in` / `password123`
- **Student:** Register a new account

---

## Security Features

- Password hashing with bcrypt
- JWT token authentication (24h expiry)
- Input validation with express-validator
- Email verification with OTP
- Role-based access control
- CORS enabled for frontend integration
- SQL injection prevention with parameterized queries