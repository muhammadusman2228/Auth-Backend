# 🔐 Auth Backend — Secure Authentication REST API

A **production-grade authentication backend** built with **Node.js**, **Express 5**, **MongoDB**, and **JWT**.  
Implements a **dual-token system** (Access + Refresh tokens), **session tracking per device**, **bcrypt password hashing**, and **secure HTTP-only cookies** — going far beyond a typical tutorial project.

---

## 📑 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [How It Works — Architecture Overview](#-how-it-works--architecture-overview)
- [Setup & Installation](#-setup--installation)
- [Environment Variables](#-environment-variables)
- [API Endpoints](#-api-endpoints)
- [File-by-File Breakdown](#-file-by-file-breakdown)
- [Security Decisions](#-security-decisions)
- [License](#-license)

---

## ✨ Features

| Feature | Description |
|---|---|
| **Dual Token System** | Short-lived access tokens (15 min) + long-lived refresh tokens (7 days) |
| **Bcrypt Password Hashing** | Passwords are hashed with `bcrypt` (salt rounds: 10) — never stored in plaintext |
| **SHA-256 Refresh Token Hashing** | Refresh tokens are hashed with `crypto` SHA-256 before storage — even if the DB leaks, tokens are useless |
| **Session Tracking** | Each login creates a session record with IP address and User-Agent (browser/device info) |
| **Secure HTTP-Only Cookies** | Refresh tokens are stored in `httpOnly`, `secure`, `sameSite` cookies — immune to XSS attacks |
| **Single Device Logout** | Revoke one session without affecting other devices |
| **Logout All Devices** | Destroy all sessions for a user at once — "log me out everywhere" |
| **Duplicate Prevention** | Registration checks for existing username OR email before creating a new user |

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| **Node.js** | Runtime environment |
| **Express 5** | Web framework (latest version with native async error handling) |
| **MongoDB + Mongoose 9** | Database & ODM for data modeling |
| **JWT (jsonwebtoken)** | Token generation and verification |
| **bcrypt** | Industry-standard password hashing (with random salt) |
| **crypto (built-in)** | SHA-256 hashing for refresh tokens |
| **cookie-parser** | Parse HTTP cookies from incoming requests |
| **dotenv** | Load environment variables from `.env` file |
| **morgan** | HTTP request logger (development) |

---

## 📁 Project Structure

```
Auth Backend/
├── server.js                          # Entry point — starts server & connects DB
├── package.json                       # Dependencies & scripts
├── .env                               # Environment variables (NOT committed)
├── .gitignore                         # Files excluded from git
│
└── src/
    ├── app.js                         # Express app setup & middleware registration
    │
    ├── config/
    │   └── config.js                  # Centralized config — reads from .env
    │
    ├── db/
    │   └── db.connect.js              # MongoDB connection handler
    │
    ├── model/
    │   ├── auth.model.js              # User schema (username, email, password)
    │   └── session.model.js           # Session schema (refreshToken, IP, user-agent, revoked)
    │
    ├── controllers/
    │   └── auth.controller.js         # All auth logic (register, login, logout, refresh, etc.)
    │
    └── routes/
        └── auth.routes.js             # Route definitions — maps URLs to controller functions
```

---

## 🧠 How It Works — Architecture Overview

### The Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        REGISTRATION FLOW                                │
│                                                                         │
│  Client ──POST /api/auth/auth──▶ Server                                │
│                                    │                                    │
│                            1. Check if user exists (username OR email)  │
│                            2. Hash password with bcrypt (salt=10)       │
│                            3. Save user to MongoDB                      │
│                            4. Generate refresh token (JWT, no expiry)   │
│                            5. Hash refresh token (SHA-256)              │
│                            6. Create session in DB (hashed token + IP)  │
│                            7. Set refresh token in httpOnly cookie      │
│                            8. Generate access token (JWT, 15m expiry)   │
│                                    │                                    │
│  Client ◀── { user, accessToken } ─┘                                   │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                          LOGIN FLOW                                     │
│                                                                         │
│  Client ──POST /api/auth/login──▶ Server                               │
│                                     │                                   │
│                             1. Validate email & password provided       │
│                             2. Find user by email                       │
│                             3. Compare password with bcrypt.compare()   │
│                             4. Generate new refresh token (JWT, 7d)     │
│                             5. Hash & store in new session              │
│                             6. Set cookie + return access token         │
│                                     │                                   │
│  Client ◀── { accessToken } ────────┘                                   │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                        REFRESH TOKEN FLOW                               │
│                                                                         │
│  Client ──GET /api/auth/refresh-token──▶ Server                        │
│              (cookie sent automatically)  │                             │
│                                   1. Extract refresh token from cookie  │
│                                   2. Verify JWT signature               │
│                                   3. Hash the token with SHA-256        │
│                                   4. Find matching, non-revoked session │
│                                   5. Generate new access token (15m)    │
│                                          │                              │
│  Client ◀── { newAccessToken } ──────────┘                              │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                         LOGOUT FLOWS                                    │
│                                                                         │
│  Single Logout:  GET /api/auth/logout                                  │
│    → Hash cookie token → Find session → Set revoked=true → Clear cookie│
│                                                                         │
│  Logout All:     GET /api/auth/logoutAll                               │
│    → Verify JWT → Delete ALL sessions for user → Clear cookie          │
└─────────────────────────────────────────────────────────────────────────┘
```

### Why Two Tokens?

| Token | Stored In | Lifespan | Purpose |
|---|---|---|---|
| **Access Token** | Client memory / `Authorization` header | 15 minutes | Used for every API call. Short-lived = less damage if stolen |
| **Refresh Token** | HTTP-only cookie | 7 days | Used ONLY to get new access tokens. Never sent in headers |

> **Key Insight:** If an access token leaks, the attacker has only 15 minutes. If the refresh token leaks, it's in an HTTP-only cookie that JavaScript can't read — XSS attacks can't steal it.

---

## ⚙ Setup & Installation

### Prerequisites

- **Node.js** v18+ installed
- **MongoDB** running locally on `mongodb://localhost:27017`

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/muhammadusman2228/Auth-Backend.git
cd Auth-Backend

# 2. Install dependencies
npm install

# 3. Create your .env file
#    (see Environment Variables section below)

# 4. Start the development server
npm run dev
```

The server will start at `http://localhost:3000`.

---

## 🔑 Environment Variables

Create a `.env` file in the root directory:

```env
MONGOOSE_URI=mongodb://localhost:27017/auth
JWT_SECRET=your_jwt_secret_here
```

| Variable | Description |
|---|---|
| `MONGOOSE_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for signing JWTs. Use a strong random string (64+ chars) |

> **⚠️ Important:** Generate your own `JWT_SECRET` using: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

---

## 📡 API Endpoints

All routes are prefixed with `/api/auth`.

### 1. Register — `POST /api/auth/auth`

Creates a new user account and returns tokens.

**Request Body:**
```json
{
  "username": "usman",
  "email": "usman@example.com",
  "password": "MySecurePass123"
}
```

**Success Response (201):**
```json
{
  "user": {
    "username": "usman",
    "email": "usman@example.com"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "sessionToken": {
    "_id": "664b...",
    "user": "664a...",
    "refreshToken": "a3f2c8...(SHA-256 hash)",
    "ip": "::1",
    "useragent": "PostmanRuntime/7.x",
    "revoked": false
  }
}
```

**Error Response (409):** User already exists.

---

### 2. Login — `POST /api/auth/login`

Authenticates an existing user.

**Request Body:**
```json
{
  "email": "usman@example.com",
  "password": "MySecurePass123"
}
```

**Success Response (200):**
```json
{
  "message": "User is logged in Successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Error Responses:**
- `400` — Missing email or password / User not found
- `401` — Invalid password

---

### 3. Get Protected Resource — `GET /api/auth/get`

Access a protected route using the access token.

**Request Header:**
```
Authorization: Bearer <accessToken>
```

**Success Response (200):**
```json
{
  "message": "The access is granted",
  "user": {
    "id": "664a...",
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Error Response (401):** Invalid or expired token.

---

### 4. Refresh Token — `GET /api/auth/refresh-token`

Gets a new access token using the refresh token cookie.

> **Note:** The refresh token is sent automatically via the HTTP-only cookie — no need to include it manually.

**Success Response (200):**
```json
{
  "message": "Token generated successfully",
  "newAccessToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Error Responses:**
- `401` — No token / invalid / expired
- `400` — Session not found or revoked

---

### 5. Logout (Single Device) — `GET /api/auth/logout`

Logs out the current device by revoking the session.

**Success Response (200):**
```json
{
  "message": "Logged out Successfully"
}
```

---

### 6. Logout All Devices — `GET /api/auth/logoutAll`

Destroys ALL sessions for the user — logs out from every device.

**Success Response (200):**
```json
{
  "message": "Logged out from all devices successfully",
  "devicesRemoved": 3
}
```

---

## 📂 File-by-File Breakdown

### `server.js` — Entry Point

```
What it does:  Boots the application
How:           1. Imports the Express app from src/app.js
               2. Calls connectDb() to connect to MongoDB
               3. Starts listening on port 3000
```

This is intentionally minimal — it only starts the server. All configuration and routing live elsewhere.

---

### `src/app.js` — Express App Configuration

```
What it does:  Configures Express middleware and routes
Middleware:    1. express.json()   → Parses JSON request bodies
               2. cookieParser()   → Parses cookies from requests
               3. Router           → Mounts all /api/auth/* routes
```

This file creates the Express app instance and exports it. The server.js file imports it and calls `.listen()`.

---

### `src/config/config.js` — Centralized Configuration

```
What it does:  Single source of truth for all config values
How:           1. Loads .env using dotenv
               2. Exports an object with mongoURI and JWT_SECRET
Why:           So no file ever reads process.env directly —
               everything goes through this one config object
```

---

### `src/db/db.connect.js` — Database Connection

```
What it does:  Connects to MongoDB using Mongoose
How:           Reads the connection string from config.js
               Calls mongoose.connect() and logs success
```

---

### `src/model/auth.model.js` — User Model

```
Fields:        username  (String, required, unique)
               email     (String, required, unique)
               password  (String, required) ← stored as bcrypt hash

Collection:    "mymodels" (Mongoose auto-pluralizes "MyModel")

Key point:     The password field stores a BCRYPT HASH, never plaintext.
               Hashing happens in the controller before saving.
```

---

### `src/model/session.model.js` — Session Model

```
Fields:        user         (ObjectId → references User model)
               refreshToken (String) ← stored as SHA-256 hash
               ip           (String) ← client IP address
               useragent    (String) ← browser/device info
               revoked      (Boolean, default: false)

Timestamps:    createdAt, updatedAt (auto-generated by Mongoose)

Key point:     Each login creates a NEW session document.
               Logout sets revoked=true (soft delete).
               LogoutAll deletes ALL sessions (hard delete).
```

---

### `src/controllers/auth.controller.js` — All Authentication Logic

This is the **brain of the application**. Contains 6 exported functions:

| Function | Purpose | Key Security Detail |
|---|---|---|
| `authController` | Register new user | Bcrypt hashes password, SHA-256 hashes refresh token |
| `get` | Protected route access | Verifies JWT from Authorization header |
| `refreshToken` | Issue new access token | Matches SHA-256 hash against DB, checks `revoked` flag |
| `login` | User login | Uses `bcrypt.compare()` for password verification |
| `logout` | Single device logout | Finds session by hashed token, sets `revoked = true` |
| `logoutAll` | All devices logout | Decodes JWT to get user ID, deletes all their sessions |

#### Why `bcrypt` for Passwords but `crypto` for Tokens?

- **Bcrypt** generates a **different hash every time** (random salt). Perfect for passwords because you use `bcrypt.compare()` to verify.
- **Crypto SHA-256** generates the **same hash every time**. Perfect for tokens because you need to `findOne({ refreshToken: hash })` in the database — you can't search with bcrypt since every hash is different.

---

### `src/routes/auth.routes.js` — Route Definitions

```
POST   /api/auth/auth           →  authController  (Register)
POST   /api/auth/login          →  login
GET    /api/auth/get             →  get             (Protected route)
GET    /api/auth/refresh-token   →  refreshToken
GET    /api/auth/logout          →  logout          (Single device)
GET    /api/auth/logoutAll       →  logoutAll       (All devices)
```

---

## 🔒 Security Decisions

### 1. Password Hashing — Bcrypt vs SHA-256

| Aspect | Bcrypt | SHA-256 |
|---|---|---|
| **Speed** | Intentionally SLOW (~100ms) | Instant |
| **Salt** | Random salt each time | No salt |
| **Brute force resistance** | Excellent — cost factor makes it unfeasible | Vulnerable without additional measures |
| **Used for** | Passwords | Refresh tokens |

**Why bcrypt for passwords?** An attacker with a database dump would need ~100ms per guess × billions of guesses = years to crack.

**Why SHA-256 for tokens?** Tokens are already 256-bit random strings — they don't need slow hashing. But we still hash them so a database leak doesn't expose raw tokens.

### 2. HTTP-Only Cookies

The refresh token is stored in a cookie with these flags:
- `httpOnly: true` — JavaScript CANNOT read this cookie (prevents XSS theft)
- `secure: true` — Cookie only sent over HTTPS
- `sameSite: true` — Cookie not sent on cross-origin requests (prevents CSRF)

### 3. Session Tracking

Every login records:
- **IP Address** — Know WHERE the login came from
- **User-Agent** — Know WHAT device/browser was used
- **Timestamp** — Know WHEN the session was created

This enables the user to see all active sessions and selectively revoke them.

### 4. Token Storage in DB

Raw refresh tokens are NEVER stored in the database. Only the SHA-256 hash is stored. This means even if an attacker gains full database access, they cannot reconstruct valid refresh tokens.

---

## 📄 License

This project is open source and available under the [ISC License](https://opensource.org/licenses/ISC).

---

**Built by [Muhammad Usman](https://github.com/muhammadusman2228)** 🚀
