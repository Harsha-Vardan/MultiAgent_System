# AI Smart Classroom

## Project Overview

This project is an AI-powered smart classroom platform with a FastAPI backend, Next.js frontend, and MongoDB database.

---

## Features

### Core Features

- **AI Student Chatbot:** Students can interact with an AI-powered chatbot for instant help and guidance.
- **Personalized Learning Plans:** The system creates study plans tailored to each student’s current level and progress.
- **Automated Quiz Generation:** Teachers can generate quizzes automatically, customized to the course and student needs.
- **Assignments:**
  - Theory-based assignments for conceptual understanding.
  - Code-based assignments that are automatically graded using test cases.
- **Progress Tracking:**
  - Teachers can track the progress of all students, as well as view detailed progress for each individual student.
  - Teachers can identify students who are progressing slowly and provide additional support.
  - Teachers can download daily or weekly progress reports for their classes (PDF export).
  - Students can track their own progress and see their strengths and areas for improvement.

### Technical & Advanced Features

- **Multi-Agent Architecture:** Modular agents for planning, analytics, grading, quizzes, and chatbots.
- **LangChain & Google GenAI Integration:** Advanced AI capabilities for code understanding, grading, and content generation.
- **Automated Code Grading:** Code assignments are checked using test cases for instant feedback.
- **Analytics Dashboard:** Teachers get visual analytics to monitor class and individual student performance.
- **Modern UI:** Built with Next.js, React, Tailwind CSS, and Framer Motion for a responsive and interactive experience.
- **Secure Authentication:** User authentication and role-based access for students and teachers.
- **PDF Report Generation:** Teachers can export student progress and analytics as downloadable PDF reports.
- **Scalable Database:** Uses MongoDB with Beanie ODM for efficient data management.

---

---

---

## Prerequisites

- Copy the `.env` file for backend configuration:
  1. Go to the `backend` folder.
  2. Create a `.env` file if it does not exist.
  3. Add the following variables (example):
     ```env
     MONGO_URL=mongodb://localhost:27017
     GOOGLE_API_KEY=your_google_genai_api_key
     GOOGLE_API_KEYS=your_google_genai_api_keys_comma_separated
     ```
  4. Replace the example values with your actual credentials.

- Python 3.8+
- Node.js (v18+ recommended)
- npm
- Docker & Docker Compose (for MongoDB)

---

## Backend Setup (FastAPI)

1. Open a terminal and navigate to the backend directory:
   ```sh
   cd backend
   ```
2. Install Python dependencies:
   ```sh
   pip install -r requirements.txt
   ```
3. Start the backend server:
   ```sh
   uvicorn main:app --reload
   ```
   The backend will run at: http://localhost:8000

---

## Frontend Setup (Next.js)

1. Open a new terminal and navigate to the frontend directory:
   ```sh
   cd frontend
   ```
2. Install Node.js dependencies:
   ```sh
   npm install
   ```
3. Start the frontend development server:
   ```sh
   npm run dev
   ```
   The frontend will run at: http://localhost:3000

---

## Database (MongoDB)

1. From the project root, start MongoDB using Docker Compose:
   ```sh
   docker-compose up -d
   ```
   MongoDB will be available at: mongodb://localhost:27017

---

## Access

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

---

## Folder Structure

- `backend/` - FastAPI backend code
- `frontend/` - Next.js frontend code
- `docker-compose.yml` - MongoDB service definition

---

## Troubleshooting

- Ensure all dependencies are installed for both backend and frontend.
- If ports 3000 or 8000 are in use, stop other services or change the port in the configuration.
- For MongoDB issues, ensure Docker is running and the container is healthy.

---
