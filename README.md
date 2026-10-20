# CA Shobhit Jain & Associates - Backend Architecture

A robust, scalable backend boilerplate built with **NestJS**, **TypeScript**, and **MongoDB (Mongoose)**, following clean architecture, strict typing, and industry best practices.

---

## 🏗️ Architecture Overview

The backend is structured for modularity and scalability:

```
Cashobhitjain_backend/
├── src/
│   ├── common/                        # Shared cross-cutting utilities
│   │   ├── constants/                 # Shared metadata keys and defaults
│   │   ├── decorators/                # Custom decorators (e.g. @ResponseMessage)
│   │   ├── dto/                       # Standard response & pagination DTOs
│   │   ├── filters/                   # Global exception filter (AllExceptionsFilter)
│   │   ├── interceptors/              # Response transform & logging interceptors
│   │   └── pipes/                     # Validation pipes (e.g. ParseObjectIdPipe)
│   ├── config/                        # Configuration & environment validation
│   │   ├── configuration.ts           # Typed environment variable loader
│   │   └── env.validation.ts          # Schema validation via class-validator
│   ├── database/                      # Database integration
│   │   └── database.module.ts         # Async Mongoose module with connection lifecycle events
│   ├── modules/                       # Feature modules
│   │   └── health/                    # Health check diagnostics & DB connectivity check
│   ├── app.controller.ts              # Root platform controller
│   ├── app.module.ts                  # Root application module
│   ├── app.service.ts                 # Platform metadata service
│   └── main.ts                        # Application bootstrap & middleware pipeline
├── .env                               # Active environment variables
├── .env.example                       # Environment variables template
├── nest-cli.json                      # NestJS CLI configuration
├── package.json                       # Dependencies & scripts
└── tsconfig.json                      # TypeScript configuration (NodeNext ESM)
```

---

## ⚡ Key Features

1. **Standardized Response Format**:
   - **Success Response**:
     ```json
     {
       "success": true,
       "message": "System health check completed",
       "data": { ... },
       "meta": null
     }
     ```
   - **Error Response**:
     ```json
     {
       "success": false,
       "message": "Validation failed",
       "data": null,
       "errors": [ ... ]
     }
     ```
2. **Global Response Interceptor**: Automatically encapsulates controller outputs into standard responses. Custom response messages can be specified with the `@ResponseMessage('...')` decorator.
3. **Global Exception Filter**: Standardizes HTTP errors, `ValidationPipe` errors, MongoDB duplicate keys (`E11000`), and CastErrors (`ObjectId`).
4. **MongoDB with Mongoose**: Dynamic async connection (`MongooseModule.forRootAsync`) with connection event logging (`connected`, `error`, `disconnected`, `reconnected`).
5. **Swagger / OpenAPI Documentation**: Automatically generated interactive API documentation at `/api/docs`.
6. **Health Diagnostics Endpoint**: Live system and MongoDB connection health check at `/api/v1/health`.
7. **CORS & Environment Management**: Fully configurable via `.env`.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18+ (tested on Node v24)
- **npm**: v9+
- **MongoDB**: Local MongoDB instance (`mongodb://localhost:27017`) or MongoDB Atlas cluster URI

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Verify or update the variables in `.env`:
```env
NODE_ENV=development
PORT=5000
API_PREFIX=api/v1
MONGODB_URI=mongodb://localhost:27017/ca_shobhit_jain_db
CORS_ORIGIN=*
SWAGGER_ENABLED=true
SWAGGER_PATH=api/docs
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Build the Project
```bash
npm run build
```

### 5. Run the Server
```bash
# Development (with hot-reload)
npm run start:dev

# Production
npm run start:prod
```

### 6. Run Tests
```bash
npm run test
```

---

## 📡 Base Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | API platform information & active endpoints |
| `GET` | `/api/v1/health` | System diagnostics & MongoDB connection status |
| `GET` | `/api/docs` | Swagger interactive OpenAPI documentation |

---

## 🧩 Adding New Feature Modules

When you are ready to create new resource APIs, scaffold them inside `src/modules/<feature-name>/`:

1. **Schema**: `schemas/<name>.schema.ts` (using `@Schema({ timestamps: true, versionKey: false })`)
2. **DTOs**: `dto/create-<name>.dto.ts`, `dto/update-<name>.dto.ts`, `dto/query-<name>.dto.ts`
3. **Service**: `<name>.service.ts` (business logic, queries, and error handling)
4. **Controller**: `<name>.controller.ts` (REST endpoints, Swagger decorators, `@ResponseMessage`)
5. **Module**: `<name>.module.ts` (register in `src/app.module.ts`)
