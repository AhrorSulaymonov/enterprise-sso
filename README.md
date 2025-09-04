# SATashkent - Single Sign-On (SSO) System

🚀 Enterprise darajadagi **Single Sign-On** (SSO) tizimi. Bu loyiha bir nechta xizmatlarni yagona autentifikatsiya va avtorizatsiya mexanizmi orqali boshqarish uchun ishlab chiqilgan.

## 📂 Loyihaning strukturasi

```
satashkent-sso/
├── auth-server/     # NestJS (Port 4000) - Authentication & Authorization
├── sso-portal/      # React (Port 3000) - User SSO Portal
├── erp-backend/     # NestJS (Port 3001) - ERP backend (student management)
├── erp-frontend/    # React (Port 5001) - ERP frontend (UI)
├── docker-compose.yml
└── package.json
```

- **Auth Server**: JWT, Redis, PostgreSQL asosida login, session va permissions boshqaruvi
- **SSO Portal**: Foydalanuvchilar uchun yagona kirish portali
- **ERP Backend**: Studentlar, kurslar, o‘qituvchilarni boshqarish (NestJS)
- **ERP Frontend**: React asosida ERP UI
- **Redis**: Session va permissions cache
- **PostgreSQL**: Asosiy ma’lumotlar bazasi

---

## 🛠️ Texnologiyalar

- **Backend**: NestJS, TypeORM, PostgreSQL, Redis
- **Frontend**: React, React Router
- **Authentication**: JWT (Access & Refresh tokens), Cookie-based auth
- **Containerization**: Docker & Docker Compose

---

## ⚙️ O‘rnatish

### 1. Repozitoriyani klonlash

```bash
git clone https://github.com/MrYusufjon/satashkent-sso.git
cd satashkent-sso
```

### 2. Dockerni ishga tushirish

```bash
npm run docker:up
```

### 3. Barcha paketlarni o‘rnatish

```bash
npm run install:all
```

### 4. Loyihani ishga tushirish

```bash
npm run dev:auth        # Auth Server (http://localhost:4000)
npm run dev:portal      # SSO Portal (http://localhost:3000)
npm run dev:erp-backend # ERP Backend (http://localhost:3001)
npm run dev:erp-frontend # ERP Frontend (http://localhost:5001)
```

---

## 🔑 Default foydalanuvchilar

- **Super Admin**

  - Username: superadmin
  - Email: superadmin@company.com
  - Parol: <Set a strong password in your .env file>

- **ERP Admin**
  - Username: erpadmin
  - Email: erpadmin@company.com
  - Parol: <Set a strong password in your .env file>

---

## 🌐 URL manzillar

- Auth Server: http://localhost:4000/api
- SSO Portal: http://localhost:3000
- ERP Backend API: http://localhost:3001/api
- ERP Frontend: http://localhost:5001

---

## 🔧 .env konfiguratsiya

### Auth Server (`auth-server/.env`)

```env
PORT=4000
DATABASE_URL=postgres://username:password@localhost:5432/satashkent_sso
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=30m
REFRESH_TOKEN_EXPIRES_IN=7d
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_strong_redis_password
NODE_ENV=development
DEFAULT_ADMIN_PASSWORD=Admin123!
```

### ERP Backend (`erp-backend/.env`)

```env
PORT=3001
DATABASE_URL=postgres://username:password@localhost:5432/satashkent_sso
AUTH_SERVER_URL=http://localhost:4000
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=StrongRedisPassword123
NODE_ENV=development
```

### ERP Frontend (`erp-frontend/.env`)

```env
PORT=5001
REACT_APP_AUTH_URL=http://localhost:4000
REACT_APP_SSO_URL=http://localhost:3000
```

### SSO Portal (`sso-portal/.env`)

```env
PORT=3000
REACT_APP_AUTH_URL=http://localhost:4000
REACT_APP_ERP_URL=http://localhost:5001
```
