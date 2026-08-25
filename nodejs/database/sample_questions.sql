-- Fix existing questions with empty section values
-- Run this script to fix any questions that have invalid section values

-- Update questions with empty section to 'general_studies'
UPDATE `questions` SET `section` = 'general_studies' WHERE `section` = '' OR `section` IS NULL;

-- Insert sample questions if table is empty or has few questions
INSERT INTO `questions` (`question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_answer`, `section`, `difficulty`) VALUES
('Who was the first President of India?', 'Dr. Rajendra Prasad', 'Dr. A.P.J. Abdul Kalam', 'Dr. S. Radhakrishnan', 'Pandit Jawaharlal Nehru', 'A', 'general_studies', 'easy'),
('Which is the longest river in India?', 'Yamuna', 'Ganga', 'Godavari', 'Krishna', 'B', 'general_studies', 'easy'),
('The Indian Constitution was adopted on which date?', '26 January 1950', '15 August 1947', '26 November 1949', '2 October 1948', 'C', 'general_studies', 'medium'),
('Which Article of the Indian Constitution deals with Right to Education?', 'Article 19', 'Article 21A', 'Article 32', 'Article 14', 'B', 'general_studies', 'medium'),
('GDP stands for?', 'Gross Domestic Product', 'General Domestic Product', 'Gross Development Product', 'General Development Product', 'A', 'general_studies', 'easy'),
('The Maratha Empire was founded by?', 'Shivaji Maharaj', 'Sambhaji Maharaj', 'Rajaram Maharaj', 'Tarabai', 'A', 'general_studies', 'easy'),
('What is the capital of Maharashtra?', 'Mumbai', 'Pune', 'Nagpur', 'Nashik', 'A', 'general_studies', 'easy'),
('Which river is known as the Ganga of South India?', 'Krishna', 'Godavari', 'Kaveri', 'Tungabhadra', 'C', 'general_studies', 'medium'),
('Who wrote the Indian National Anthem?', 'Rabindranath Tagore', 'Bankim Chandra Chatterjee', 'Mahatma Gandhi', 'Sarojini Naidu', 'A', 'general_studies', 'easy'),
('How many states are there in India?', '27', '28', '29', '30', 'B', 'general_studies', 'easy'),
('Which planet is known as the Red Planet?', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'B', 'general_studies', 'easy'),
('The Quit India Movement was launched in which year?', '1940', '1942', '1944', '1946', 'B', 'general_studies', 'medium'),
('Who is known as the Father of the Indian Constitution?', 'Mahatma Gandhi', 'Jawaharlal Nehru', 'B.R. Ambedkar', 'Sardar Patel', 'C', 'general_studies', 'easy'),
('Which is the largest state of India by area?', 'Maharashtra', 'Madhya Pradesh', 'Rajasthan', 'Uttar Pradesh', 'C', 'general_studies', 'medium'),
('The first battle of Panipat was fought in which year?', '1526', '1556', '1576', '1600', 'A', 'general_studies', 'medium'),
('If 5x + 3 = 23, what is the value of x?', '4', '5', '3', '6', 'A', 'csat', 'easy'),
('What is 15% of 200?', '25', '30', '35', '40', 'B', 'csat', 'easy'),
('Find the next number in the series: 2, 6, 12, 20, ?', '30', '32', '28', '24', 'A', 'csat', 'medium'),
('If A = 1, B = 2, C = 3, what is the value of CAB?', '312', '321', '123', '132', 'A', 'csat', 'easy'),
('What is the square root of 144?', '11', '12', '13', '14', 'B', 'csat', 'easy'),
('Which of the following is a prime number?', '15', '21', '23', '27', 'C', 'csat', 'medium'),
('A train travels 120 km in 2 hours. What is its speed?', '50 km/h', '60 km/h', '70 km/h', '80 km/h', 'B', 'csat', 'easy'),
('What is 25% of 400?', '75', '100', '125', '150', 'B', 'csat', 'easy'),
('If a + b = 10 and a - b = 4, find the value of a', '6', '7', '8', '9', 'B', 'csat', 'medium'),
('Find the missing number: 3, 9, 27, ?', '54', '72', '81', '90', 'C', 'csat', 'medium'),
('A shopkeeper sells an item for Rs 120 with 20% profit. What was the cost price?', '96', '100', '104', '108', 'B', 'csat', 'medium'),
('If x:y = 3:4 and y:z = 2:3, find x:z', '1:2', '2:3', '1:3', '3:4', 'A', 'csat', 'hard'),
('How many prime numbers are there between 1 and 20?', '6', '7', '8', '9', 'C', 'csat', 'medium'),
('A car travels 300 km in 5 hours. How long will it take to travel 420 km at the same speed?', '6 hours', '7 hours', '8 hours', '9 hours', 'B', 'csat', 'medium'),
('Find the HCF of 24 and 36', '6', '8', '12', '18', 'C', 'csat', 'medium')
ON DUPLICATE KEY UPDATE `section` = VALUES(`section`);

-- Show summary
SELECT section, COUNT(*) as count FROM questions GROUP BY section;