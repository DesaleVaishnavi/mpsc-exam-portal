import React, { useState, useEffect } from 'react';
import { Upload, FileText, Users, BarChart3, Plus, Edit, Trash2, Eye, Loader2, AlertCircle, CheckCircle, X, Search, RefreshCw } from 'lucide-react';
import apiService from '../services/api';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    // Dashboard stats
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalQuestions: 0,
        totalTests: 0,
        averageScore: 0,
        questionsBySection: [],
        recentTests: [],
        topPerformers: []
    });

    // Questions state
    const [questions, setQuestions] = useState([]);
    const [questionsLoading, setQuestionsLoading] = useState(false);
    const [questionFilter, setQuestionFilter] = useState({ section: 'all', search: '' });

    // Students state
    const [students, setStudents] = useState([]);
    const [studentsLoading, setStudentsLoading] = useState(false);

    // PDF Upload State
    const [pdfFile, setPdfFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [processingComplete, setProcessingComplete] = useState(false);
    const [currentMessage, setCurrentMessage] = useState(0);
    const [messageInterval, setMessageInterval] = useState(null);
    const [progressInterval, setProgressInterval] = useState(null);

    const aiMessages = [
        '🤖 AI Agent is reading your PDF…',
        '🧠 Understanding questions and answers…',
        '⚙️ Generating smart MCQs…',
        '📊 Preparing database-ready queries…',
        '🔍 Analyzing content structure…',
        '✨ Optimizing question quality…'
    ];

    // Modal states
    const [showQuestionModal, setShowQuestionModal] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [questionForm, setQuestionForm] = useState({
        question_text: '',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_answer: 'A',
        section: 'general_studies',
        difficulty: 'medium'
    });

    useEffect(() => {
        if (activeTab === 'dashboard') {
            fetchDashboardStats();
        } else if (activeTab === 'questions') {
            fetchQuestions();
        } else if (activeTab === 'students') {
            fetchStudents();
        }
    }, [activeTab]);

    // Fetch dashboard stats
    const fetchDashboardStats = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await apiService.getAdminDashboard();
            if (response.success) {
                setStats(response.data);
            }
        } catch (err) {
            console.error('Error fetching dashboard stats:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fetch questions
    const fetchQuestions = async () => {
        try {
            setQuestionsLoading(true);
            const filters = {};
            if (questionFilter.section !== 'all') {
                filters.section = questionFilter.section;
            }
            const response = await apiService.getQuestions(filters);
            if (response.success) {
                setQuestions(response.data);
            }
        } catch (err) {
            console.error('Error fetching questions:', err);
            setError(err.message);
        } finally {
            setQuestionsLoading(false);
        }
    };

    // Fetch students
    const fetchStudents = async () => {
        try {
            setStudentsLoading(true);
            const response = await apiService.getAllStudents();
            if (response.success) {
                setStudents(response.data);
            }
        } catch (err) {
            console.error('Error fetching students:', err);
            setError(err.message);
        } finally {
            setStudentsLoading(false);
        }
    };

    // Handle PDF Selection
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.type !== 'application/pdf') {
                setError('Please select a valid PDF file.');
                return;
            }
            if (file.size > 10 * 1024 * 1024) { // 10MB limit
                setError('File size exceeds 10MB limit.');
                return;
            }
            // In a real app, we would check page count using pdf.js here
            // For now, we assume valid
            setPdfFile(file);
            setError(null); // Clear previous errors
        }
    };

    // Cancel upload
    const handleCancelUpload = () => {
        if (messageInterval) clearInterval(messageInterval);
        if (progressInterval) clearInterval(progressInterval);
        setUploading(false);
        setProcessingComplete(false);
        setUploadProgress(0);
        setCurrentMessage(0);
    };

    // Handle PDF Upload
    const handlePdfUpload = async () => {
        if (!pdfFile) {
            setError('Please select a PDF file to upload.');
            return;
        }

        try {
            setUploading(true);
            setProcessingComplete(false);
            setUploadProgress(0);
            setCurrentMessage(0);
            setError(null);
            setSuccess(null);

            // Rotate messages every 2 seconds
            const msgInterval = setInterval(() => {
                setCurrentMessage(prev => (prev + 1) % aiMessages.length);
            }, 2000);
            setMessageInterval(msgInterval);

            // Simulate upload progress
            const progInterval = setInterval(() => {
                setUploadProgress(prev => {
                    if (prev >= 90) {
                        clearInterval(progInterval);
                        return 90;
                    }
                    return prev + Math.random() * 15;
                });
            }, 800);
            setProgressInterval(progInterval);

            const formData = new FormData();
            formData.append('file', pdfFile);
            
            const response = await fetch('http://localhost:5001/ai/pdf', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            console.log('====================================');
            console.log(result);
            console.log('====================================');
            clearInterval(msgInterval);
            clearInterval(progInterval);
            setUploadProgress(100);

            if (result.status == 'success' && result.executed_queries) {
                console.log('====================================');
                console.log(result.status);
                console.log('====================================');
                await apiService.executeQueries(result.executed_queries);
                setProcessingComplete(true);
                
                setTimeout(() => {
                    setSuccess(`✅ AI Processing Completed Successfully! ${result.executed_queries.length} questions extracted and added.`);
                    setPdfFile(null);
                    setUploading(false);
                    setProcessingComplete(false);
                    setUploadProgress(0);
                    setTimeout(() => setSuccess(null), 5000);
                }, 2000);
            } else {
                throw new Error(result.errors || 'Failed to process PDF');
            }

        } catch (err) {
            console.error('Upload failed:', err);
            setError('Failed to upload PDF: ' + err.message);
            setUploading(false);
            setProcessingComplete(false);
            setUploadProgress(0);
        }
    };

    // Handle question form change
    const handleQuestionFormChange = (field, value) => {
        setQuestionForm(prev => ({ ...prev, [field]: value }));
    };

    // Open add question modal
    const openAddQuestionModal = () => {
        setEditingQuestion(null);
        setQuestionForm({
            question_text: '',
            option_a: '',
            option_b: '',
            option_c: '',
            option_d: '',
            correct_answer: 'A',
            section: 'general_studies',
            difficulty: 'medium'
        });
        setShowQuestionModal(true);
    };

    // Open edit question modal
    const openEditQuestionModal = (question) => {
        setEditingQuestion(question);
        setQuestionForm({
            question_text: question.question_text,
            option_a: question.option_a,
            option_b: question.option_b,
            option_c: question.option_c,
            option_d: question.option_d,
            correct_answer: question.correct_answer,
            section: question.section,
            difficulty: question.difficulty
        });
        setShowQuestionModal(true);
    };

    // Save question (create or update)
    const saveQuestion = async () => {
        try {
            setError(null);

            // Validation
            if (!questionForm.question_text || !questionForm.option_a || !questionForm.option_b ||
                !questionForm.option_c || !questionForm.option_d) {
                setError('Please fill in all fields');
                return;
            }

            if (editingQuestion) {
                // Update
                await apiService.updateQuestion(editingQuestion.id, questionForm);
                setSuccess('Question updated successfully');
            } else {
                // Create
                await apiService.createQuestion(questionForm);
                setSuccess('Question created successfully');
            }

            setShowQuestionModal(false);
            fetchQuestions();

            // Clear success after 3 seconds
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.message);
        }
    };

    // Delete question
    const deleteQuestion = async (id) => {
        if (!window.confirm('Are you sure you want to delete this question?')) return;

        try {
            await apiService.deleteQuestion(id);
            setSuccess('Question deleted successfully');
            fetchQuestions();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.message);
        }
    };

    // Filter questions
    const filteredQuestions = questions.filter(q => {
        if (questionFilter.search) {
            return q.question_text.toLowerCase().includes(questionFilter.search.toLowerCase());
        }
        return true;
    });

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Premium AI Processing Overlay */}
            {uploading && (
                <div className="fixed inset-0 bg-gradient-to-br from-black via-slate-900 to-black bg-opacity-70 flex items-center justify-center z-50 backdrop-blur-sm">
                    <style>{`
                        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-20px); } }
                        @keyframes glow { 0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(59, 130, 246, 0.3); } 50% { box-shadow: 0 0 30px rgba(59, 130, 246, 0.8), 0 0 60px rgba(59, 130, 246, 0.5); } }
                        @keyframes pulse-ring { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(2); opacity: 0; } }
                        @keyframes scan { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }
                        .float-animation { animation: float 3s ease-in-out infinite; }
                        .glow-effect { animation: glow 2s ease-in-out infinite; }
                        .pulse-ring { animation: pulse-ring 2s ease-out infinite; }
                        .scan-line { animation: scan 2s ease-in-out infinite; }
                    `}</style>
                    
                    <div className="max-w-md w-full mx-4">
                        {!processingComplete ? (
                            <div className="text-center">
                                {/* AI Brain Icon with Glow */}
                                <div className="mb-8 flex justify-center">
                                    <div className="relative w-32 h-32 float-animation">
                                        {/* Outer glow ring */}
                                        <div className="absolute inset-0 rounded-full border-2 border-blue-400 border-opacity-30 glow-effect"></div>
                                        
                                        {/* Pulse rings */}
                                        <div className="absolute inset-0 rounded-full border border-blue-500 border-opacity-50 pulse-ring"></div>
                                        <div className="absolute inset-0 rounded-full border border-blue-500 border-opacity-30" style={{ animationDelay: '0.5s' }} ClassName="pulse-ring"></div>
                                        
                                        {/* Center orb */}
                                        <div className="absolute inset-4 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 glow-effect flex items-center justify-center">
                                            {/* Neural network pattern */}
                                            <div className="relative w-full h-full flex items-center justify-center">
                                                <div className="text-4xl">🧠</div>
                                                {/* Scanning line */}
                                                <div className="absolute inset-0 rounded-full overflow-hidden">
                                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white to-transparent opacity-20 scan-line"></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Dynamic Message */}
                                <div className="mb-6 h-12 flex items-center justify-center">
                                    <p className="text-lg font-bold text-white animate-pulse">
                                        {aiMessages[currentMessage]}
                                    </p>
                                </div>

                                {/* Progress Bar with Gradient */}
                                <div className="mb-6">
                                    <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden shadow-lg">
                                        <div
                                            className="h-3 rounded-full transition-all duration-500 bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 shadow-lg"
                                            style={{ width: `${uploadProgress}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-sm text-blue-300 mt-2 font-semibold">{Math.round(uploadProgress)}% Complete</p>
                                </div>

                                {/* Animated dots */}
                                <div className="flex justify-center space-x-3 mb-6">
                                    <div className="w-3 h-3 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                                    <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                </div>

                                {/* Cancel Button */}
                                <button
                                    onClick={handleCancelUpload}
                                    className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        ) : (
                            <div className="text-center">
                                {/* Success Animation */}
                                <div className="mb-8 flex justify-center">
                                    <div className="relative w-32 h-32">
                                        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center animate-pulse">
                                            <div className="text-5xl">✅</div>
                                        </div>
                                    </div>
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-2">Processing Complete!</h3>
                                <p className="text-green-300 text-lg">AI has successfully analyzed your PDF</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" style={{ opacity: uploading ? 0.3 : 1, pointerEvents: uploading ? 'none' : 'auto', transition: 'opacity 0.3s ease' }}>
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
                    <p className="text-gray-600 mt-2">Manage questions, students, and view analytics</p>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <AlertCircle className="h-5 w-5 text-red-500" />
                            <p className="text-red-700">{error}</p>
                        </div>
                        <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-500" />
                            <p className="text-green-700">{success}</p>
                        </div>
                        <button onClick={() => setSuccess(null)} className="text-green-500 hover:text-green-700">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {/* Tabs */}
                <div className="bg-white rounded-xl shadow-md mb-8">
                    <div className="border-b border-gray-200">
                        <nav className="flex space-x-8 px-6">
                            {[
                                { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
                                { id: 'questions', label: 'Questions', icon: FileText },
                                { id: 'students', label: 'Students', icon: Users },
                                { id: 'pdf_upload', label: 'Upload PDF', icon: Upload }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 transition-colors ${activeTab === tab.id
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <tab.icon className="h-5 w-5" />
                                    <span className="font-medium">{tab.label}</span>
                                </button>
                            ))}
                        </nav>
                    </div>

                    <div className="p-6">
                        {/* Dashboard Tab */}
                        {activeTab === 'dashboard' && (
                            <>
                                {loading ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                    </div>
                                ) : (
                                    <>
                                        {/* Stats Cards */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                            <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-blue-100">Total Students</p>
                                                        <p className="text-3xl font-bold mt-1">{stats.totalStudents}</p>
                                                    </div>
                                                    <Users className="h-10 w-10 text-blue-200" />
                                                </div>
                                            </div>

                                            <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-green-100">Total Questions</p>
                                                        <p className="text-3xl font-bold mt-1">{stats.totalQuestions}</p>
                                                    </div>
                                                    <FileText className="h-10 w-10 text-green-200" />
                                                </div>
                                            </div>

                                            <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-purple-100">Tests Taken</p>
                                                        <p className="text-3xl font-bold mt-1">{stats.totalTests}</p>
                                                    </div>
                                                    <BarChart3 className="h-10 w-10 text-purple-200" />
                                                </div>
                                            </div>

                                            <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 text-white">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-orange-100">Avg. Score</p>
                                                        <p className="text-3xl font-bold mt-1">{stats.averageScore}</p>
                                                    </div>
                                                    <BarChart3 className="h-10 w-10 text-orange-200" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Recent Activity */}
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                            {/* Recent Tests */}
                                            <div className="bg-gray-50 rounded-xl p-6">
                                                <h3 className="text-lg font-semibold mb-4">Recent Tests</h3>
                                                {stats.recentTests && stats.recentTests.length > 0 ? (
                                                    <div className="space-y-3">
                                                        {stats.recentTests.slice(0, 5).map((test, index) => (
                                                            <div key={index} className="bg-white rounded-lg p-4 flex items-center justify-between">
                                                                <div>
                                                                    <p className="font-medium text-gray-900">{test.student_name}</p>
                                                                    <p className="text-sm text-gray-500">{test.student_email}</p>
                                                                </div>
                                                                <div className="text-right">
                                                                    <p className="font-semibold text-primary">{parseFloat(test.total_score).toFixed(2)}</p>
                                                                    <p className="text-sm text-gray-500">{formatDate(test.start_time)}</p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 text-center py-8">No tests taken yet</p>
                                                )}
                                            </div>

                                            {/* Top Performers */}
                                            <div className="bg-gray-50 rounded-xl p-6">
                                                <h3 className="text-lg font-semibold mb-4">Top Performers</h3>
                                                {stats.topPerformers && stats.topPerformers.length > 0 ? (
                                                    <div className="space-y-3">
                                                        {stats.topPerformers.map((student, index) => (
                                                            <div key={index} className="bg-white rounded-lg p-4 flex items-center justify-between">
                                                                <div className="flex items-center space-x-3">
                                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${index === 0 ? 'bg-yellow-100 text-yellow-600' :
                                                                        index === 1 ? 'bg-gray-100 text-gray-600' :
                                                                            'bg-orange-100 text-orange-600'
                                                                        }`}>
                                                                        {index + 1}
                                                                    </div>
                                                                    <div>
                                                                        <p className="font-medium text-gray-900">{student.name}</p>
                                                                        <p className="text-sm text-gray-500">{student.tests_taken} tests</p>
                                                                    </div>
                                                                </div>
                                                                <div className="text-right">
                                                                    <p className="font-semibold text-green-600">
                                                                        {parseFloat(student.avg_score).toFixed(2)} avg
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-500 text-center py-8">No data available</p>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </>
                        )}

                        {/* Questions Tab */}
                        {activeTab === 'questions' && (
                            <>
                                {/* Actions Bar */}
                                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                                    <div className="flex items-center space-x-4">
                                        <div className="relative">
                                            <Search className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                                            <input
                                                type="text"
                                                placeholder="Search questions..."
                                                value={questionFilter.search}
                                                onChange={(e) => setQuestionFilter(prev => ({ ...prev, search: e.target.value }))}
                                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                            />
                                        </div>
                                        <select
                                            value={questionFilter.section}
                                            onChange={(e) => {
                                                setQuestionFilter(prev => ({ ...prev, section: e.target.value }));
                                                setTimeout(fetchQuestions, 100);
                                            }}
                                            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                        >
                                            <option value="all">All Sections</option>
                                            <option value="general_studies">General Studies</option>
                                            <option value="csat">CSAT</option>
                                        </select>
                                    </div>

                                    <div className="flex items-center space-x-3">
                                        <button
                                            onClick={fetchQuestions}
                                            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                        >
                                            <RefreshCw className="h-4 w-4" />
                                            <span>Refresh</span>
                                        </button>
                                        <button
                                            onClick={openAddQuestionModal}
                                            className="flex items-center space-x-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                                        >
                                            <Plus className="h-4 w-4" />
                                            <span>Add Question</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Questions Table */}
                                {questionsLoading ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                    </div>
                                ) : filteredQuestions.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        ID
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Question
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Section
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Difficulty
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Answer
                                                    </th>
                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Actions
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {filteredQuestions.map((question) => (
                                                    <tr key={question.id} className="hover:bg-gray-50">
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                            #{question.id}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="text-sm text-gray-900 max-w-md truncate">
                                                                {question.question_text}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className={`px-2 py-1 text-xs rounded-full ${question.section === 'general_studies'
                                                                ? 'bg-blue-100 text-blue-800'
                                                                : 'bg-green-100 text-green-800'
                                                                }`}>
                                                                {question.section === 'general_studies' ? 'General Studies' : 'CSAT'}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className={`px-2 py-1 text-xs rounded-full ${question.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                                                                question.difficulty === 'hard' ? 'bg-red-100 text-red-700' :
                                                                    'bg-yellow-100 text-yellow-700'
                                                                }`}>
                                                                {question.difficulty}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className="bg-primary text-white px-2 py-1 rounded text-xs font-medium">
                                                                {question.correct_answer}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                            <button
                                                                onClick={() => openEditQuestionModal(question)}
                                                                className="text-primary hover:text-blue-700 mr-3"
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => deleteQuestion(question.id)}
                                                                className="text-red-600 hover:text-red-800"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-12">
                                        <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No questions found</p>
                                        <button
                                            onClick={openAddQuestionModal}
                                            className="mt-4 text-primary hover:text-blue-700 font-medium"
                                        >
                                            Add your first question
                                        </button>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Students Tab */}
                        {activeTab === 'students' && (
                            <>
                                {studentsLoading ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                    </div>
                                ) : students.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Student
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Email
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Phone
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Tests Taken
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Avg. Score
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                        Registered
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {students.map((student) => (
                                                    <tr key={student.id} className="hover:bg-gray-50">
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center">
                                                                <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-medium">
                                                                    {student.name.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div className="ml-3">
                                                                    <p className="text-sm font-medium text-gray-900">{student.name}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                            {student.email}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                            {student.phone || '-'}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                            {student.tests_taken || 0}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className="text-sm font-medium text-green-600">
                                                                {student.avg_score ? parseFloat(student.avg_score).toFixed(2) : '-'}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                            {formatDate(student.created_at)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-12">
                                        <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No students registered yet</p>
                                    </div>
                                )}
                            </>
                        )}

                        {/* PDF Upload Tab */}
                        {activeTab === 'pdf_upload' && (
                            <div className="max-w-3xl mx-auto">
                                <div className="bg-white rounded-xl shadow-md p-8">
                                    <div className="text-center mb-8">
                                        <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <FileText className="h-10 w-10 text-red-600" />
                                        </div>
                                        <h2 className="text-2xl font-bold text-gray-900">Upload MPSC Exam PDF</h2>
                                        <p className="text-gray-600 mt-2">
                                            Upload official MPSC question paper PDFs to automatically parse and add questions to the question bank.
                                            <br />
                                            <span className="text-sm text-gray-500">(Max 20 pages allowed per file)</span>
                                        </p>
                                    </div>

                                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-primary transition-colors cursor-pointer"
                                        onClick={() => document.getElementById('pdf-upload').click()}>
                                        <input
                                            type="file"
                                            id="pdf-upload"
                                            accept=".pdf"
                                            className="hidden"
                                            onChange={handleFileChange}
                                        />
                                        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                        {pdfFile ? (
                                            <div>
                                                <p className="font-semibold text-lg text-primary">{pdfFile.name}</p>
                                                <p className="text-sm text-gray-500">{(pdfFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                            </div>
                                        ) : (
                                            <div>
                                                <p className="text-gray-900 font-medium">Click to upload or drag and drop</p>
                                                <p className="text-gray-500 text-sm mt-1">PDF files only (Max 10MB)</p>
                                            </div>
                                        )}
                                    </div>

                                    {uploading && (
                                        <div className="mt-6">
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="text-gray-600">Uploading & Parsing...</span>
                                                <span className="font-medium text-primary">{uploadProgress}%</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div
                                                    className="bg-primary h-2 rounded-full transition-all duration-300"
                                                    style={{ width: `${uploadProgress}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-8 flex justify-center">
                                        <button
                                            onClick={handlePdfUpload}
                                            disabled={!pdfFile || uploading}
                                            className="bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                                        >
                                            {uploading ? (
                                                <>
                                                    <Loader2 className="h-5 w-5 animate-spin" />
                                                    <span>Processing...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="h-5 w-5" />
                                                    <span>Upload PDF</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Question Modal - INLINE to prevent re-render issues */}
            {showQuestionModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                            <h3 className="text-lg font-semibold">
                                {editingQuestion ? 'Edit Question' : 'Add New Question'}
                            </h3>
                            <button onClick={() => setShowQuestionModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            {/* Question Text */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                                <textarea
                                    value={questionForm.question_text}
                                    onChange={(e) => setQuestionForm(prev => ({ ...prev, question_text: e.target.value }))}
                                    rows={3}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="Enter the question text..."
                                />
                            </div>

                            {/* Options - Individual inputs to avoid key issues */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Option A
                                        {questionForm.correct_answer === 'A' && (
                                            <span className="ml-2 text-green-600">(Correct)</span>
                                        )}
                                    </label>
                                    <input
                                        type="text"
                                        value={questionForm.option_a}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, option_a: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                        placeholder="Enter option A..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Option B
                                        {questionForm.correct_answer === 'B' && (
                                            <span className="ml-2 text-green-600">(Correct)</span>
                                        )}
                                    </label>
                                    <input
                                        type="text"
                                        value={questionForm.option_b}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, option_b: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                        placeholder="Enter option B..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Option C
                                        {questionForm.correct_answer === 'C' && (
                                            <span className="ml-2 text-green-600">(Correct)</span>
                                        )}
                                    </label>
                                    <input
                                        type="text"
                                        value={questionForm.option_c}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, option_c: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                        placeholder="Enter option C..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Option D
                                        {questionForm.correct_answer === 'D' && (
                                            <span className="ml-2 text-green-600">(Correct)</span>
                                        )}
                                    </label>
                                    <input
                                        type="text"
                                        value={questionForm.option_d}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, option_d: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                        placeholder="Enter option D..."
                                    />
                                </div>
                            </div>

                            {/* Correct Answer, Section, Difficulty */}
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Correct Answer</label>
                                    <select
                                        value={questionForm.correct_answer}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, correct_answer: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="A">A</option>
                                        <option value="B">B</option>
                                        <option value="C">C</option>
                                        <option value="D">D</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                                    <select
                                        value={questionForm.section}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, section: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="general_studies">General Studies</option>
                                        <option value="csat">CSAT</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
                                    <select
                                        value={questionForm.difficulty}
                                        onChange={(e) => setQuestionForm(prev => ({ ...prev, difficulty: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="easy">Easy</option>
                                        <option value="medium">Medium</option>
                                        <option value="hard">Hard</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
                            <button
                                onClick={() => setShowQuestionModal(false)}
                                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={saveQuestion}
                                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-700"
                            >
                                {editingQuestion ? 'Update' : 'Create'} Question
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;