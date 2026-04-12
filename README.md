# AI Smart Classroom

## Project Overview

This project is an AI-powered smart classroom platform with a FastAPI backend, Next.js frontend, and MongoDB database.

---

## Features

- **AI Student Chatbot:** Students can interact with an AI-powered chatbot for instant help and guidance.
- **Personalized Learning Plans:** The system creates study plans tailored to each student’s current level and progress.
- **Automated Quiz Generation:** Teachers can generate quizzes automatically, customized to the course and student needs.
- **Assignments:**
  - Theory-based assignments for conceptual understanding.
  - Code-based assignments that are automatically graded using test cases.
- **Progress Tracking:**
  - Teachers can track the progress of all students, as well as view detailed progress for each individual student.
  - Teachers can identify students who are progressing slowly and provide additional support.
  - Teachers can download daily or weekly progress reports for their classes.
  - Students can track their own progress and see their strengths and areas for improvement.

---

---

## Prerequisites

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
