# Deployment & Remote Access Guide

## part 1: Accessing from Another Device (Local Network)
To access this project from another mobile or laptop on the same Wi-Fi network:

1.  **Find your IP Address**:
    *   Open Terminal/Command Prompt.
    *   Type `ipconfig` (Windows) or `ifconfig` (Mac/Linux).
    *   Look for **IPv4 Address** (e.g., `192.168.1.10` or `192.168.29.xxx`).

2.  **Configure Frontend**:
    *   Open `package.json` in the React project (`src` folder or root).
    *   Update the `start` script:
        ```json
        "scripts": {
          "start": "react-scripts start --host 0.0.0.0"
        }
        ```
    *   *Note: If using Vite, update `vite.config.js`:*
        ```javascript
        server: { host: true }
        ```

3.  **Update API URL**:
    *   Go to `src/utils/api.js` (or wherever `API_BASE_URL` is defined).
    *   Change `localhost` to your IP address:
        ```javascript
        const API_BASE_URL = 'http://192.168.1.10:5000/api'; // Replace with YOUR IP
        ```

4.  **Run the App**:
    *   Start Backend: `npm run dev` (Ensure backend listens on `0.0.0.0` or default).
    *   Start Frontend: `npm start`.

5.  **Access on Mobile**:
    *   Open browser on mobile.
    *   Type: `http://192.168.1.10:3000` (Use your IP).

---

## Part 2: Hosting the Project (Cloud Deployment)

### 1. Database Hosting (MySQL)
You need a cloud database.
*   **Provider**: [Aiven.io](https://aiven.io/) or [Clever Cloud](https://www.clever-cloud.com/).
*   **Steps**:
    1.  Create a free account.
    2.  Create a **MySQL** service.
    3.  Copy the `Host`, `Port`, `User`, `Password`, and `Database Name`.
    4.  Update your local `.env` file with these credentials to test.
    5.  Run your `schema.sql` script on this cloud database (using a tool like DBeaver or MySQL Workbench connected to the cloud host).

### 2. Backend Hosting (Node.js)
*   **Provider**: [Render](https://render.com/) or [Railway.app](https://railway.app/).
*   **Steps**:
    1.  Push your backend code to **GitHub**.
    2.  Login to Render/Railway.
    3.  Click **"New Web Service"**.
    4.  Connect your GitHub repo.
    5.  **Build Command**: `npm install`
    6.  **Start Command**: `node server.js`
    7.  **Environment Variables**: Add all variables from your `.env` (DB_HOST, DB_PASS, JWT_SECRET, etc.).
    8.  Deploy! You will get a URL like `https://my-exam-api.onrender.com`.

### 3. Frontend Hosting (React)
*   **Provider**: [Vercel](https://vercel.com/) or [Netlify](https://netlify.com/).
*   **Steps**:
    1.  Push your frontend code to GitHub.
    2.  Login to Vercel.
    3.  **"Add New Project"** -> Import Git Repo.
    4.  **Build Settings**:
        *   Framework: `Create React App` (or Vite if using Vite).
        *   Build Command: `npm run build`
        *   Output Directory: `build` (or `dist`).
    5.  **Environment Variables**:
        *   Add `REACT_APP_API_URL` (or similar) and set functionality to your **Backend URL** from Step 2 (e.g., `https://my-exam-api.onrender.com/api`).
    6.  Click **Deploy**.

### Summary of Links
*   **Frontend**: `https://your-project.vercel.app` (Give this to students)
*   **Backend**: `https://your-api.onrender.com` (Internal use)
*   **Database**: `aws-us-east-1...aivencloud.com` (Cloud storage)

This setup ensures your exam portal is accessible from anywhere in the world!
