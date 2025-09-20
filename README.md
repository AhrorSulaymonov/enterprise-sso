# Enterprise - Single Sign-On (SSO) System

🚀Enterprise-grade **Single Sign-On** (SSO) system. This project is designed to manage multiple services through a single authentication and authorization mechanism.

## 📂 The structure of the project

```
satashkent-sso/
├── auth-server/     # NestJS (Port 4000) - Authentication & Authorization
├── sso-portal/      # React (Port 3000) - User SSO Portal
├── erp-backend/     # NestJS (Port 3001) - ERP backend (student management)
├── erp-frontend/    # React (Port 5001) - ERP frontend (UI)
├── docker-compose.yml
└── package.json
```

- **Auth Server**: Login, session and permissions management based on JWT, Redis, PostgreSQL
- **SSO Portal**: Single login portal for users
- **ERP Backend**:Manage students, courses, teachers (NestJS)
- **ERP Frontend**: ERP UI based on React
- **Redis**: Session and permissions cache
- **PostgreSQL**: Main database

---

## 🛠️ Technologies

- **Backend**: NestJS, TypeORM, PostgreSQL, Redis
- **Frontend**: React, React Router
- **Authentication**: JWT (Access & Refresh tokens), Cookie-based auth
- **Containerization**: Docker & Docker Compose

---

## ⚙️ Installation

### 1. Cloning a repository

```bash
git clone https://github.com/AhrorSulaymonov/enterprise-sso.git
cd satashkent-sso
```

### 2. Run Docker

```bash
npm run docker:up
```

### 3. Install all packages

```bash
npm run install:all
```

### 4.Launch the project

```bash
npm run dev:auth        # Auth Server (http://localhost:4000)
npm run dev:portal      # SSO Portal (http://localhost:3000)
npm run dev:erp-backend # ERP Backend (http://localhost:3001)
npm run dev:erp-frontend # ERP Frontend (http://localhost:5001)
```

---

## 🔑 Default users

- **Super Admin**

  - Username: superadmin
  - Email: superadmin@company.com
  - Parol: <Set a strong password in your .env file>

- **ERP Admin**
  - Username: erpadmin
  - Email: erpadmin@company.com
  - Parol: <Set a strong password in your .env file>

---

## 🌐 URL addresses

- Auth Server: http://localhost:4000/api
- SSO Portal: http://localhost:3000
- ERP Backend API: http://localhost:3001/api
- ERP Frontend: http://localhost:5001
