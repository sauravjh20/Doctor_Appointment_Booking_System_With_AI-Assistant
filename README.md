# Doctor Appointment Booking System with AI Assistant

### A Full-Stack AI-Powered Healthcare Platform for Smart Scheduling, Triage, and Administration

---

## Abstract

The *Doctor Appointment Booking System with AI Assistant* is a full-stack web-based healthcare management application designed to streamline doctor-patient interactions through intelligent automation. It enables patients to register, search for doctors, and book appointments online, while doctors and administrators can efficiently manage schedules, profiles, and hospital operations via dedicated dashboards. A key innovation of the system is its AI-powered assistant, which leverages both rule-based logic and OpenAI’s large language model to provide non-diagnostic triage support—analyzing user symptoms and suggesting possible conditions with urgency levels such as routine, urgent, or emergency. Built using the MERN stack (MongoDB, Express.js, React, and Node.js) with Razorpay for secure payment processing and Cloudinary for media storage, this project demonstrates how artificial intelligence can enhance accessibility, improve patient experience, and bring digital transformation to modern healthcare appointment systems.

---

## Overview

The **Doctor Appointment Booking System with AI Assistant** is a comprehensive full-stack healthcare management platform that allows **patients**, **doctors**, and **administrators** to interact within a single system.  
It simplifies **booking medical appointments**, **managing hospital operations**, and **providing AI-based triage assistance**.

The project integrates **AI-driven symptom analysis** using **OpenAI’s GPT models** to guide patients with safe, non-diagnostic suggestions and urgency levels (Routine, Urgent, Emergency).

---

## Objectives

- To develop an accessible **web-based appointment booking system**.  
- To enhance **patient experience** with **AI-assisted symptom triage**.  
- To streamline **hospital operations** for doctors and administrators.  
- To establish a **role-based access system** (Admin / Doctor / User).  
- To integrate **secure payment gateways** (Razorpay).  
- To utilize **Cloudinary** for secure image storage.  
- To demonstrate a **scalable MERN-stack architecture** with AI integration.

---

## System Architecture

**Frontend:** React (Vite) + Tailwind CSS  
**Backend:** Node.js (Express.js)  
**Database:** MongoDB (Mongoose ODM)  
**Cloud Storage:** Cloudinary (for image uploads)  
**AI Integration:** OpenAI API (GPT-4o-mini model)  
**Payments:** Razorpay  
**Authentication:** JWT (JSON Web Tokens)  
**Middleware:** Multer (for file uploads)  

THe following diagram illustrates simple System Architecture

![System Architecture](./SystemArchitecture.png)

---

## Data Flow Diagram

The following diagram illustrates how data flows between the user interfaces, backend API, and external services such as MongoDB Atlas, Cloudinary, Razorpay, and OpenAI.

![Data Flow Diagram](./DataFlowDiagram.jpg)

---


## Data Sources

This project **does not use external datasets**.  
All data (user, doctor, and appointment records) are stored dynamically within **MongoDB Atlas**, created through user input in the application.  
AI responses are powered by **OpenAI API**, specifically the **GPT-4o-mini** model.  

**Data Components:**
- **User data:** Created during registration and login processes.  
- **Doctor data:** Added by admin users through the dashboard.  
- **Appointment data:** Generated dynamically by patients booking appointments.  
- **AI Triage Data:** Textual inputs processed in real-time by the OpenAI API.  

**External APIs Used:**
- OpenAI GPT-4o-mini → [https://platform.openai.com/](https://platform.openai.com/)  
- Cloudinary (image hosting) → [https://cloudinary.com/](https://cloudinary.com/)  
- Razorpay (payment gateway) → [https://razorpay.com/](https://razorpay.com/)  
- MongoDB Atlas (cloud database) → [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)  

---

## MongoDB Atlas API Integration

The backend connects to **MongoDB Atlas** using Mongoose ODM, allowing for secure, scalable, and cloud-based data handling.

- **MongoDB Atlas Connection:**  
  `mongodb+srv://<username>:<password>@cluster0.mongodb.net/HMS`  
- **Official API Reference:**  
  [https://www.mongodb.com/docs/atlas/api/](https://www.mongodb.com/docs/atlas/api/)  
- **Mongoose Documentation:**  
  [https://mongoosejs.com/docs/api.html](https://mongoosejs.com/docs/api.html)  

Used in:
- `/backend/config/mongodb.js` → Establishes MongoDB Atlas connection.  
- `/backend/models` → Defines Mongoose schemas for **users**, **doctors**, and **appointments**.

---

## AI Assistant Module

### Features
- **Rule-Based Triage:**  
  Detects symptoms and red flags based on text and severity metrics.  
- **LLM-Powered Triage (`/api/ai/triage/gpt`):**  
  Uses GPT-4o-mini for structured triage outputs (summary, care advice, urgency).  
- **AI Chat Assistant (`/api/ai/chat`):**  
  Provides safe, general health guidance via conversational input.  
- **Red-Flag Detection:**  
  Automatically flags emergency cases such as “chest pain” or “shortness of breath”.

---

## Tools & Technologies

| Category | Tools & Libraries |
|-----------|------------------|
| **Frontend** | React 18, Vite, React Router DOM, Tailwind CSS, Axios, React Toastify |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose, Multer, CORS, Dotenv |
| **AI & NLP** | OpenAI SDK (`gpt-4o-mini`), Custom rule-based triage algorithms |
| **Payments** | Razorpay API |
| **Cloud Storage** | Cloudinary |
| **Security** | JWT Authentication, Bcrypt Password Hashing, Validator.js |
| **Development Tools** | Postman, Nodemon, Git |

---

## Code and Documentation Structure

| Component | Description | Type |
|------------|-------------|------|
| `/frontend` | React code for patient and doctor dashboards | Code |
| `/admin` | React admin dashboard (manage doctors, users, appointments) | Code |
| `/backend` | Node.js + Express REST API | Code |
| `/backend/controllers` | Main logic for users, doctors, admins, and AI modules | Code |
| `/backend/models` | MongoDB schemas for users, doctors, and appointments | Code |
| `/backend/routes` | Express API endpoints | Code |
| `/backend/config` | Configuration files (DB, Cloudinary) | Code |
| `/backend/middleware` | Authentication, file upload middlewares | Code |
| `/README.md` | Project documentation and guide | Documentation |
| `/Commands.txt` | Commands and guide to run project | Text |

---

## User Roles and Permissions

| Role | Description | Key Permissions |
|------|--------------|-----------------|
| **Admin** | Hospital administrator | Manage doctors, approve appointments, view system stats |
| **Doctor** | Registered practitioner | Manage appointments, update profile, mark availability |
| **Patient / User** | Registered patient | Book appointments, make payments, use AI assistant |

---

## Payment Integration

**Razorpay** is used for all online payments:
- Each payment is linked to a unique `appointmentId`.  
- Confirmation updates appointment status in MongoDB.  
- Payments are verified securely via `verifyRazorpay()` on the backend.

---

## Database Models

### User Model
Stores patient data (name, email, password, gender, date of birth, and image).  
Password secured via **Bcrypt**.

### Doctor Model
Stores doctor details including specialization, degree, experience, fees, and availability.

### Appointment Model
Links `userId`, `docId`, `slotDate`, `slotTime`, and payment status.  
Each record tracks the complete lifecycle of a booked appointment.

---

## API Endpoints Summary

| Endpoint | Method | Description |
|-----------|--------|-------------|
| `/api/user/register` | POST | Register a new user |
| `/api/user/login` | POST | User login |
| `/api/user/book-appointment` | POST | Book an appointment |
| `/api/doctor/login` | POST | Doctor login |
| `/api/doctor/appointments` | GET | Retrieve doctor’s appointments |
| `/api/admin/login` | POST | Admin login |
| `/api/ai/chat` | POST | AI chat assistant |
| `/api/ai/triage` | POST | Rule-based triage |
| `/api/ai/triage/gpt` | POST | GPT-powered triage |
| `/api/ai/triage/config` | GET | Retrieve triage questionnaire schema |

---

## Future Enhancements

- Integration with **wearable health devices** (e.g., heart rate, BP).  
- Fine-tuned **medical AI model** integration for clinical accuracy.  
- Dedicated **mobile app** (React Native or Flutter).  
- Support for **Electronic Medical Records (EMR)**.  
- Smart **reminders and prescription management**.  
- Multi-language support for **AI chat**.

---

##  Project Structure

```bash
Doctor_Appointment_Booking_System_with_AI_assistant/
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── assets/            # Images & icons
│   │   ├── components/        # Navbar, Sidebar
│   │   ├── context/           # React Context (App, Doctor, Admin)
│   │   ├── pages/             # Page components for Admin & Doctor panels
│   │   ├── App.jsx            # Main routing & layout
│   │   └── main.jsx           # Entry point
│   ├── package.json
│   └── vite.config.js
├── admin/                     # React admin
│   ├── src/
│   │   ├── assets/            # Images & icons
│   │   ├── components/        # Navbar, Sidebar
│   │   ├── context/           # React Context (App, Doctor, Admin)
│   │   ├── pages/             # Page components for Admin & Doctor panels
│   │   ├── App.jsx            # Main routing & layout
│   │   └── main.jsx           # Entry point
│   ├── package.json
│   └── vite.config.js
│
├── backend/                   # Node.js backend
│   ├── config/                # DB & Cloudinary configs
│   ├── controllers/           # Core business logic
│   │   ├── aiController.js    # AI triage + chat
│   │   ├── adminController.js
│   │   ├── doctorController.js
│   │   └── userController.js
│   ├── models/                # MongoDB Schemas
│   ├── middleware/            # Auth & Multer
│   ├── routes/                # Express Routes
│   ├── server.js              # Entry point
│   └── package.json
│
└── README.md

---
