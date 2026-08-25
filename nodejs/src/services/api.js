const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const token = localStorage.getItem('mpsc_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.errors?.[0]?.msg || 'Request failed');
      }

      return data;
    } catch (error) {
      throw new Error(error.message || 'Network error');
    }
  }

  // ==================== AUTH ENDPOINTS ====================
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async verifyOTP(email, otp) {
    return this.request('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  }

  async resendOTP(email) {
    return this.request('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async verifyToken() {
    return this.request('/auth/verify-token');
  }

  // ==================== QUESTION ENDPOINTS ====================
  async getQuestions(filters = {}) {
    const params = new URLSearchParams();
    if (filters.section) params.append('section', filters.section);
    if (filters.difficulty) params.append('difficulty', filters.difficulty);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/questions${queryString}`);
  }

  async getQuestionsForTest(section, count) {
    const params = new URLSearchParams();
    if (section) params.append('section', section);
    if (count) params.append('count', count);
    return this.request(`/questions/test?${params.toString()}`);
  }

  async getQuestionById(id) {
    return this.request(`/questions/${id}`);
  }

  async getQuestionStats() {
    return this.request('/questions/stats');
  }

  async createQuestion(questionData) {
    return this.request('/questions', {
      method: 'POST',
      body: JSON.stringify(questionData),
    });
  }

  async createBulkQuestions(questions, pdfId = null) {
    return this.request('/questions/bulk', {
      method: 'POST',
      body: JSON.stringify({ questions, pdf_id: pdfId }),
    });
  }

  async updateQuestion(id, questionData) {
    return this.request(`/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(questionData),
    });
  }

  async deleteQuestion(id) {
    return this.request(`/questions/${id}`, {
      method: 'DELETE',
    });
  }

  async executeQueries(queries) {
    return this.request('/questions/execute-queries', {
      method: 'POST',
      body: JSON.stringify({ queries }),
    });
  }

  // ==================== TEST ENDPOINTS ====================
  async createTestSession(config) {
    return this.request('/test/session', {
      method: 'POST',
      body: JSON.stringify({
        section: config.section,
        duration_minutes: config.duration,
        negative_marking: config.negativeMarking,
        question_count: config.questionCount
      }),
    });
  }

  async submitTest(sessionId, answers, violations = []) {
    return this.request('/test/submit', {
      method: 'POST',
      body: JSON.stringify({ sessionId, answers, violations }),
    });
  }

  async terminateTest(sessionId, reason) {
    return this.request('/test/terminate', {
      method: 'POST',
      body: JSON.stringify({ sessionId, reason }),
    });
  }

  async getTestHistory() {
    return this.request('/test/history');
  }

  async getTestResults(sessionId) {
    return this.request(`/test/results/${sessionId}`);
  }

  async getStudentStats() {
    return this.request('/test/stats');
  }

  // ==================== ADMIN ENDPOINTS ====================
  async getAdminDashboard() {
    return this.request('/admin/dashboard');
  }

  async getAllStudents() {
    return this.request('/admin/students');
  }

  async getStudentDetails(id) {
    return this.request(`/admin/students/${id}`);
  }

  async getAllTests(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.section) params.append('section', filters.section);
    if (filters.limit) params.append('limit', filters.limit);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/admin/tests${queryString}`);
  }

  async savePdfFile(filename, size) {
    return this.request('/admin/pdf', {
      method: 'POST',
      body: JSON.stringify({ filename, size }),
    });
  }

  async getPdfFiles() {
    return this.request('/admin/pdf');
  }
}

export default new ApiService();