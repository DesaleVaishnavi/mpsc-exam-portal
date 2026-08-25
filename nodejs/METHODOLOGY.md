# MPSC Exam Portal - Project Methodology

## 1. Project Overview
The **MPSC Exam Portal** is an advanced, AI-powered computer-based testing (CBT) platform designed to simulate the rigorous environment of competitive exams. It features a secure, proctored environment for students and a comprehensive management dashboard for administrators.

## 2. Technology Stack
We have employed a modern **MERN Stack** (MySQL, Express, React, Node.js) for high performance and scalability:

*   **Frontend**: 
    *   **React.js**: For building a dynamic, single-page application (SPA).
    *   **Tailwind CSS**: For utility-first, responsive, and premium UI design.
    *   **TensorFlow.js**: For client-side AI proctoring (Face Detection).
    *   **Lucide React**: For modern iconography.

*   **Backend**: 
    *   **Node.js & Express.js**: For a robust RESTful API.
    *   **MySQL**: Relational database for structured data (questions, users, results).
    *   **JWT (JSON Web Tokens)**: For secure, stateless authentication.

*   **Storage & Services**:
    *   **Local File System (mock)**: For PDF processing (simulated).
    *   **Web Audio API** & **MediaStream API**: For real-time proctoring.

## 3. Core Features & Methodology

### A. Secure Examination (The "Lockdown" Approach)
To ensure integrity, we utilize a multi-layered proctoring system:
1.  **Tab Switching Detection**: Uses the Page Visibility API to detect if a user leaves the exam tab. A strict limit of 3 switches triggers termination.
2.  **AI Face Detection**: Uses `blazeface` to monitor the webcam feed in real-time.
    *   **0 Faces**: Detects absence of the candidate.
    *   **>1 Face**: Detects unauthorized individuals.
3.  **Audio Analysis**: Monitors ambient noise levels using Web Audio API analysis (FFT) to detect conversations or disturbances.
4.  **Full Screen Enforcement**: Forces the browser into Kiosk mode (Fullscreen) to prevent accessing other apps.
5.  **Input Blocking**: Disables Right-Click, Copy/Paste, and special key combinations (Alt+Tab, Ctrl+C, etc.).

### B. Admin Management
*   **Role-Based Access Control (RBAC)**: Distinct flows for 'admin' and 'student'.
*   **Question Bank Management**: Full CRUD capabilities for questions, categorized by section (CSAT, General Studies) and Difficulty (Easy, Medium, Hard).
*   **PDF Parsing (Simulated)**: Feature to upload MPSC exam PDFs to bulk-import questions (currently a UI prototype).

### C. Scalable Architecture
*   **Backend-for-Frontend (BFF)** pattern where the API is tailored to UI needs.
*   **Connection Pooling**: Optimized MySQL connections with auto-reconnect logic to handle traffic.

## 4. Workflow
1.  **Authentication**: User logs in/registers. Token stored in HTTP-only cookies/Local Storage.
2.  **Dashboard**: User views stats and available tests.
3.  **Test Environment**:
    *   System Check (Camera/Mic).
    *   Test loads (Questions fetched).
    *   Timer starts.
    *   Proctoring runs in background loop.
4.  **Submission**: Answers sent to backend, scored against DB, results stored.
5.  **Analysis**: Detailed report generated showing correct vs incorrect answers.

## 5. Deployment Strategy
*   **Frontend**: Hosted on Vercel/Netlify for global CDN distribution.
*   **Backend**: Hosted on Render/Railway/Heroku.
*   **Database**: Managed Cloud MySQL (e.g., Aiven, AWS RDS).

This methodology ensures a balance between User Experience (UX) and strict Exam Security.
