-- MPSC Exam Portal Database Schema
-- Run this file to set up the database

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS mpsc_exam_system;
USE mpsc_exam_system;

-- --------------------------------------------------------
-- Table: users - Stores registered and verified users
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','student') NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `is_verified` tinyint(1) DEFAULT 0,
  `otp` varchar(6) DEFAULT NULL,
  `otp_expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: pending_users - Users awaiting OTP verification
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pending_users` (
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','student') NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `otp` varchar(6) NOT NULL,
  `otp_expires_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`email`),
  KEY `idx_pending_users_otp` (`otp`,`otp_expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: pdf_file - Uploaded question papers
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pdf_file` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `filename` text NOT NULL,
  `size` text NOT NULL,
  `create_at` date NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: questions - Question bank
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `questions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pdf_id` int(11) DEFAULT NULL,
  `question_text` text NOT NULL,
  `option_a` varchar(500) NOT NULL,
  `option_b` varchar(500) NOT NULL,
  `option_c` varchar(500) NOT NULL,
  `option_d` varchar(500) NOT NULL,
  `correct_answer` enum('A','B','C','D') NOT NULL,
  `section` enum('general_studies','csat') NOT NULL DEFAULT 'general_studies',
  `difficulty` enum('easy','medium','hard') DEFAULT 'medium',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_questions_section` (`section`),
  KEY `fk_questions_pdf` (`pdf_id`),
  CONSTRAINT `fk_questions_pdf` FOREIGN KEY (`pdf_id`) REFERENCES `pdf_file` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: test_sessions - Test session tracking
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `test_sessions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `section` enum('general_studies','csat') NOT NULL,
  `duration_minutes` int(11) NOT NULL,
  `negative_marking` tinyint(1) DEFAULT 0,
  `start_time` timestamp NOT NULL DEFAULT current_timestamp(),
  `end_time` timestamp NULL DEFAULT NULL,
  `status` enum('ongoing','completed','terminated') DEFAULT 'ongoing',
  `total_score` decimal(5,2) DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_test_sessions_student` (`student_id`),
  CONSTRAINT `test_sessions_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: test_answers - Student answers for each question
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `test_answers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `session_id` int(11) NOT NULL,
  `question_id` int(11) NOT NULL,
  `selected_answer` enum('A','B','C','D') DEFAULT NULL,
  `is_correct` tinyint(1) DEFAULT NULL,
  `time_spent` int(11) DEFAULT 0,
  `marked_for_review` tinyint(1) DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_session_question` (`session_id`,`question_id`),
  KEY `question_id` (`question_id`),
  KEY `idx_test_answers_session` (`session_id`),
  CONSTRAINT `test_answers_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `test_sessions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `test_answers_ibfk_2` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: proctoring_violations - Logged proctoring violations
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `proctoring_violations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `session_id` int(11) NOT NULL,
  `violation_type` enum('tab_switch','copy_paste','camera_off','mic_off','suspicious_activity','face_movement') NOT NULL,
  `severity` enum('low','medium','high') DEFAULT 'medium',
  `timestamp` timestamp NOT NULL DEFAULT current_timestamp(),
  `details` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_violations_session` (`session_id`),
  CONSTRAINT `proctoring_violations_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `test_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Insert default admin user (password: password123)
-- --------------------------------------------------------
INSERT IGNORE INTO `users` (`email`, `password`, `role`, `name`, `phone`, `is_verified`) VALUES
('admin@mpsc.gov.in', '$2a$10$huMytCGbLbrSNTQccRX7e.X84xsVAomSz7cpLtvr1d.2l6JxGTyGy', 'admin', 'Admin', '9876543210', 1);

-- --------------------------------------------------------
-- Insert sample questions
-- --------------------------------------------------------
INSERT IGNORE INTO `questions` (`question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_answer`, `section`, `difficulty`) VALUES
('Who was the first President of India?', 'Dr. Rajendra Prasad', 'Dr. A.P.J. Abdul Kalam', 'Dr. S. Radhakrishnan', 'Pandit Jawaharlal Nehru', 'A', 'general_studies', 'easy'),
('Which is the longest river in India?', 'Yamuna', 'Ganga', 'Godavari', 'Krishna', 'B', 'general_studies', 'easy'),
('The Indian Constitution was adopted on which date?', '26 January 1950', '15 August 1947', '26 November 1949', '2 October 1948', 'C', 'general_studies', 'medium'),
('Which Article of the Indian Constitution deals with Right to Education?', 'Article 19', 'Article 21A', 'Article 32', 'Article 14', 'B', 'general_studies', 'medium'),
('GDP stands for?', 'Gross Domestic Product', 'General Domestic Product', 'Gross Development Product', 'General Development Product', 'A', 'general_studies', 'easy'),
('The Maratha Empire was founded by?', 'Shivaji Maharaj', 'Sambhaji Maharaj', 'Rajaram Maharaj', 'Tarabai', 'A', 'general_studies', 'easy'),
('What is the capital of Maharashtra?', 'Mumbai', 'Pune', 'Nagpur', 'Nashik', 'A', 'general_studies', 'easy'),
('Which river is known as the Ganga of South India?', 'Krishna', 'Godavari', 'Kaveri', 'Tungabhadra', 'C', 'general_studies', 'medium'),
('If 5x + 3 = 23, what is the value of x?', '4', '5', '3', '6', 'A', 'csat', 'easy'),
('What is 15% of 200?', '25', '30', '35', '40', 'B', 'csat', 'easy'),
('Find the next number in the series: 2, 6, 12, 20, ?', '30', '32', '28', '24', 'A', 'csat', 'medium'),
('If A = 1, B = 2, C = 3, what is the value of CAB?', '312', '321', '123', '132', 'A', 'csat', 'easy'),
('What is the square root of 144?', '11', '12', '13', '14', 'B', 'csat', 'easy'),
('Which of the following is a prime number?', '15', '21', '23', '27', 'C', 'csat', 'medium'),
('A train travels 120 km in 2 hours. What is its speed?', '50 km/h', '60 km/h', '70 km/h', '80 km/h', 'B', 'csat', 'easy');

COMMIT;
