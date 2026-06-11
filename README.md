# Contact Management System (CMS)

A professional, feature-complete, modern full-stack web application designed for secure and efficient contact organization. Built with a Spring Boot REST API backend, a React (Vite) frontend styled with a premium neon dark theme, and a SQL Server database, this system provides comprehensive user authentication, contacts CRUD management, paginated list view with live search, bulk CSV import/export, complete logging, and quality audit capabilities.

---

## Table of Contents
1. [Key Features](#key-features)
2. [Technology Stack](#technology-stack)
   - [Backend](#backend)
   - [Frontend](#frontend)
3. [Architecture and Design](#architecture-and-design)
   - [Database Schema (Entity Relationship)](#database-schema-entity-relationship)
   - [Backend Package Structure](#backend-package-structure)
   - [Frontend Folder Structure](#frontend-folder-structure)
4. [Security Configuration](#security-configuration)
   - [JWT Implementation](#jwt-implementation)
   - [CORS Policies](#cors-policies)
5. [CSV Data Operations](#csv-data-operations)
   - [CSV Format Specification](#csv-format-specification)
   - [Import Validation and Row Skipping](#import-validation-and-row-skipping)
   - [Export Mechanism](#export-mechanism)
6. [Logging & Auditing](#logging--auditing)
7. [SonarQube Code Quality & Security](#sonarqube-code-quality--security)
   - [Local Server Setup](#local-server-setup)
   - [Running Scanner for Backend](#running-scanner-for-backend)
   - [Running Scanner for Frontend](#running-scanner-for-frontend)
   - [Quality Gate Constraints](#quality-gate-constraints)
8. [Getting Started (Installation & Run Guide)](#getting-started-installation--run-guide)
   - [Prerequisites](#prerequisites)
   - [Running the Backend](#running-the-backend)
   - [Running the Frontend](#running-the-frontend)
9. [Testing Framework](#testing-framework)
   - [Available Tests](#available-tests)
   - [Executing Tests](#executing-tests)
10. [API Endpoint Documentation](#api-endpoint-documentation)
    - [Authentication API](#authentication-api)
    - [Contacts API](#contacts-api)

---

## Key Features

- **User Authentication**: Secure signup and signin using JWT (JSON Web Tokens), BCrypt password hashing, and token-based private routes in the React frontend.
- **Profile Management**: Profile page displaying user information and a secure change-password portal.
- **Contacts Management**: Full CRUD (Create, Read, Update, Delete) capability for contacts. Each contact can have multiple email addresses and phone numbers.
- **Dynamic Field Allocation**: Modal form allowing users to dynamically add, edit, or delete multiple email addresses and phone numbers with custom tags/labels.
- **Paginated Listing & Live Search**: High-performance paginated table view with active/debounced search by name, email, or phone.
- **Bulk CSV Export**: Streams user-owned contacts into a standard CSV file format.
- **Bulk CSV Import**: Uploads a CSV file, validates rows against strict criteria, reports successes and failures with reasons, and bulk-saves valid records.
- **Comprehensive Logging**: Detailed logging using SLF4J and Logback, logging key events (registrations, logins, errors, import/export stats).
- **Code Quality Gates**: Integrated SonarQube configs with custom gates to prevent code smells and security vulnerabilities.

---

## Technology Stack

### Backend
- **Core Framework**: Spring Boot 3.5.4 (Java 17)
- **Security**: Spring Security (Stateless JWT authentication, BCryptPasswordEncoder)
- **Data Layer**: Spring Data JPA (Hibernate ORM)
- **Database**: MS SQL Server (with SQL Server JDBC Driver)
- **Testing**: JUnit 5, Mockito, SpringBootTest, and H2 database (for in-memory integration testing)
- **Utility Libraries**: Lombok, Jakarta Validation API (JSR-380), OpenCSV (5.9) for CSV parsing

### Frontend
- **Core Library**: React 19.1.1 (Vite 7.1.7 as build tool and dev server)
- **Routing**: `react-router-dom` (7.9.0)
- **Form Handling**: `react-hook-form` (7.62.0)
- **HTTP Client**: `axios` (1.12.2) with Request & Response interceptors
- **Icons & Styling**: `react-icons` (5.6.0), Vanilla CSS (Custom design system implementing a premium glassmorphic dark theme)
- **Notifications**: `react-toastify` (11.1.0)
- **Static Analysis**: `sonarqube-scanner` (4.3.6)

---

## Architecture and Design

### Database Schema (Entity Relationship)

The database schema is defined in [schema.sql](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/resources/schema.sql) and is structured to handle relational cascades and user ownership:

```mermaid
erDiagram
    USERS {
        bigint id PK "IDENTITY"
        nvarchar(100) first_name
        nvarchar(100) last_name
        nvarchar(320) email UK
        nvarchar(50) phone
        nvarchar(255) password_hash
        datetime2 created_at
    }
    CONTACTS {
        bigint id PK "IDENTITY"
        nvarchar(100) first_name
        nvarchar(100) last_name
        nvarchar(100) title
        bigint user_id FK "FK_contacts_users"
        datetime2 created_at
        datetime2 updated_at
    }
    EMAIL_ADDRESSES {
        bigint id PK "IDENTITY"
        bigint contact_id FK "FK_email_addresses_contacts"
        nvarchar(320) email
        nvarchar(20) label "WORK, PERSONAL, OTHER"
    }
    PHONE_NUMBERS {
        bigint id PK "IDENTITY"
        bigint contact_id FK "FK_phone_numbers_contacts"
        nvarchar(50) number
        nvarchar(20) label "WORK, HOME, PERSONAL, OTHER"
    }

    USERS ||--o{ CONTACTS : owns
    CONTACTS ||--o{ EMAIL_ADDRESSES : has
    CONTACTS ||--o{ PHONE_NUMBERS : has
```

### Backend Package Structure

The Spring Boot backend is structured under the `com.cms.contactmanagement` package following clear domain layers:

- [**`config/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/config): Spring Security, JWT validation filters, JWT utilities, and CORS configurations.
- [**`controller/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/controller): REST endpoints exposed to the frontend (`AuthController`, `ContactController`).
- [**`dto/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/dto): Data Transfer Objects used to define API contracts.
- [**`entity/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/entity): JPA entities representing database tables and associated labels.
- [**`exception/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/exception): Custom domain exceptions and the `GlobalExceptionHandler` which maps exception types to unified REST response bodies.
- [**`repository/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/repository): JPA Repositories encapsulating native queries and user-specific lookup methods.
- [**`service/`**](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/service): Service contracts and their implementations (`impl/`) containing core transaction boundaries and business validation.

### Frontend Folder Structure

The React project is located in `frontend/src/` and uses components and hooks to separate UI logic from page layouts:

- [**`components/`**](file:///c:/Users/kousa/Desktop/CMS/frontend/src/components): Reusable parts of the interface:
  - `AppShell.jsx`: Layout wrapper providing page structure.
  - `Navbar.jsx`: Global header providing links, profile display, and logout.
  - `PrivateRoute.jsx`: Route guard ensuring only authenticated sessions view pages.
  - `ContactFormModal.jsx`: Modal that handles contact creation and edits with dynamically added rows for emails and phone numbers.
  - `DeleteConfirmModal.jsx`: Confirmation modal for contact deletion.
  - `ChangePasswordModal.jsx`: Portal to reset current user passwords.
- [**`pages/`**](file:///c:/Users/kousa/Desktop/CMS/frontend/src/pages): App pages matching the routes:
  - `LoginPage.jsx` & `RegisterPage.jsx`: Authentication entry pages.
  - `ContactListPage.jsx`: Core page listing contacts in a responsive table, handling searching, pagination, and bulk CSV operations.
  - `ContactDetailPage.jsx`: Detail cards showing multiple contact phones, emails, and meta information.
  - `ProfilePage.jsx`: Details on the current user with options to change password.
  - `NotFoundPage.jsx` & `HomePage.jsx`: Static helper screens.
- [**`services/`**](file:///c:/Users/kousa/Desktop/CMS/frontend/src/services): API connectors.
  - `api.js`: Centrally defined Axios instance containing interceptors for token headers (outgoing) and 401 handling (incoming logout).
- [**`index.css`**](file:///c:/Users/kousa/Desktop/CMS/frontend/src/index.css): Core stylesheet defining custom CSS custom properties (variables) for the neon dark theme, resets, layouts, components, skeletons, animations, and typography tokens.

---

## Security Configuration

Security policies are enforced at both the API and client level.

### JWT Implementation
1. **Login Flow**: Upon providing a valid password matching the hashed DB value, the system generates a JWT signed with HS256 containing the user's email as the subject, valid for the configured period (default 1 hour).
2. **Stateless Requests**: The token is returned to the client and stored in `localStorage`. 
3. **Request Filtering**: Every API request sends the token in the `Authorization: Bearer <token>` header. The backend's [JwtAuthenticationFilter](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/config/JwtAuthenticationFilter.java) checks the signature, extracts the user email, and sets the authenticated principal in Spring Security's `SecurityContext`.
4. **Auth Recovery (401 Interceptor)**: The frontend's Axios interceptor automatically detects `401 Unauthorized` responses. If a request fails authentication (e.g. token expired), it deletes the local credentials and redirects the browser back to `/login`.

### CORS Policies
The backend [CorsConfig](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/java/com/cms/contactmanagement/config/CorsConfig.java) specifies the authorized origins, headers, and methods:
- Allowed Origins: `http://localhost:3000` (can be configured based on runtime properties)
- Allowed Methods: `GET`, `POST`, `PUT`, `DELETE`, `OPTIONS`
- Allowed Headers: `*`
- Allow Credentials: `true` (enables cross-site cookie sharing and Authorization headers)

---

## CSV Data Operations

### CSV Format Specification
CSV data files must use standard formatting containing the following five columns:
```csv
First Name,Last Name,Title,Emails,Phone Numbers
```

- **First Name & Last Name**: Required text fields.
- **Title**: Optional job title.
- **Emails**: Semicolon-separated list of emails, optionally prefixed with a label (e.g. `WORK:email@domain.com;PERSONAL:email2@domain.com`). If no label is specified, it defaults to `OTHER`. Supported labels: `WORK`, `PERSONAL`, `OTHER`.
- **Phone Numbers**: Semicolon-separated list of numbers, optionally prefixed with a label (e.g. `MOBILE:+12345678;HOME:(555) 000-1111`). If no label is specified, it defaults to `OTHER`. Supported labels: `WORK`, `HOME`, `PERSONAL`, `OTHER`.

Example row:
```csv
John,Doe,Software Engineer,WORK:john.doe@company.com;john.doe@gmail.com,WORK:+123456789;HOME:0987654321
```

### Import Validation and Row Skipping
The import endpoint `POST /api/contacts/import` processes file uploads row-by-row inside a database transaction:
- **Missing Required Fields**: Rows with empty first or last names are skipped, incrementing `skippedCount` and adding a details record in `skippedReasons`.
- **Invalid Formats**:
  - Emails are checked against standard regex: `^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,6}$`
  - Phones are checked against: `^[0-9+\-\(\)\s]{3,20}$`
  - Rows containing invalid entries are skipped entirely to prevent corrupt data entry.
- **Successful Entries**: All valid rows are parsed into contact entities and mapped in bulk to the logged-in user's database records. The response contains detailed statistics (`totalRows`, `importedSuccessfully`, `skippedCount`, `skippedReasons`).

### Export Mechanism
The export endpoint `GET /api/contacts/export` pulls all contacts for the authenticated user and streams them directly into the response writer as `text/csv`. Data is escaped according to RFC-4180 rules (doubling inner double quotes, surrounding cells with commas or quotes in double quotes) to ensure Excel compatibility.

---

## Logging & Auditing

The system uses SLF4J and Logback. Logs are outputted to the console and written recursively to rolling files inside `/logs/cms-backend.log`.

### Events Audited (at `INFO` level)
- **User Management**: User registrations, logins, and password changes.
- **Contacts Management**: Contact creation, updates, and deletion events, indicating the user who executed the task.
- **CSV Handling**: CSV exports and imports, tracking the user ID and successfully imported/skipped record counts.

### Troubleshooting (at `WARN` / `ERROR` level)
- **Auth Failures**: Warning log for bad login credentials and rejected JWT attempts.
- **Exceptions**: Global exception captures write error-level entries including stack traces to facilitate remote troubleshooting.

---

## SonarQube Code Quality & Security

The project is preconfigured to match SonarQube quality gates.

### Local Server Setup
Run SonarQube in a local Docker container:
```bash
docker pull sonarqube:community
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
```
Access the server at `http://localhost:9000` (Default credentials: `admin` / `admin`).

### Running Scanner for Backend
Inside the `/backend` folder:
```bash
mvn clean compile
mvn sonar:sonar -Dsonar.host.url=http://localhost:9000
```

### Running Scanner for Frontend
Ensure `sonarqube-scanner` is installed and run:
```bash
cd frontend
npm run sonar
```

### Quality Gate Constraints
A custom Quality Gate named `CMS Gate` must be configured inside SonarQube:
1. Under **Quality Gates** in the top navigation, click **Create**.
2. Add a condition on **New Code**:
   - Metric: **Critical Issues** (or **Blocker Issues**)
   - Operator: `is greater than`
   - Value: `0`
3. Associate both the `cms-backend` and `cms-frontend` projects with this gate to ensure no code builds with outstanding critical vulnerabilities.

---

## Getting Started (Installation & Run Guide)

### Prerequisites
- **Java Development Kit (JDK)**: Version 17 or higher
- **Maven**: 3.8+
- **Node.js**: Version 18+ (with `npm`)
- **Database**: MS SQL Server instance (Running locally or as a Docker container)

### Running the Backend
1. **Configure Environment Variables**:
   Update `backend/src/main/resources/application.properties` or set environment variables:
   - `DB_URL`: JDBC connection string for your SQL Server.
   - `DB_USERNAME`: Database username (default `sa`).
   - `DB_PASSWORD`: Database password.
   - `JWT_SECRET`: A secure key used for signing JWTs (must be at least 256 bits for HS256).
   - `JWT_EXPIRATION_MS`: Expiration time in milliseconds.

2. **Execute Database Script**:
   Optionally execute [schema.sql](file:///c:/Users/kousa/Desktop/CMS/backend/src/main/resources/schema.sql) in your SQL Server database to create tables and constraints, or allow Hibernate to update them automatically via `spring.jpa.hibernate.ddl-auto=update`.

3. **Start the Application**:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   The backend API will run on `http://localhost:8080`.

### Running the Frontend
1. **Install Dependencies**:
   ```bash
   cd frontend
   npm install
   ```
2. **Launch Development Server**:
   ```bash
   npm run dev
   ```
   The React app will launch on `http://localhost:5173`. Open your browser and navigate to the address.

---

## Testing Framework

The backend features standard unit tests alongside end-to-end integration tests using an H2 database.

### Available Tests
1. **`CmsIntegrationTest`**: E2E integration test class utilizing H2. Verifies the entire workflow: User registration $\to$ login $\to$ contact creation $\to$ update $\to$ list filtering $\to$ CSV export validation $\to$ CSV import validation.
2. **Service Tests**:
   - `ContactServiceImplTest`: Mockito-based tests verifying ownership, CRUD, and bulk save logic.
   - `UserServiceImplTest`: Tests registering users and updating passwords.
3. **Controller Tests**:
   - `ContactControllerWebMvcTest`: MVC mock tests testing security constraints and serialization of contact endpoints.
   - `AuthControllerWebMvcTest`: MVC mock tests testing user login and authentication controllers.

### Executing Tests
To execute all backend tests:
```bash
cd backend
mvn test
```
Tests automatically use configuration properties defined in `backend/src/test/resources/application-test.properties`, booting up H2 in MSSQLServer compatibility mode.

---

## API Endpoint Documentation

All REST responses format errors as JSON objects conforming to the `ApiError` format (contains `timestamp`, `status`, `error`, and `message`).

### Authentication API
All endpoints are prefix-grouped under `/api/auth`.

| Method | Endpoint | Auth Required | Description | Request Body | Response (200/201) |
|---|---|---|---|---|---|
| **POST** | `/api/auth/register` | No | Creates a new user profile. | `UserRegistrationRequestDto` | `UserRegistrationResponseDto` |
| **POST** | `/api/auth/login` | No | Auths credentials and returns a JWT. | `LoginRequestDto` | `AuthResponseDto` (token + user) |
| **POST** | `/api/auth/change-password` | **Yes** | Updates password for authenticated user. | `ChangePasswordRequestDto` | `204 No Content` |

### Contacts API
All endpoints are prefix-grouped under `/api/contacts`.

| Method | Endpoint | Auth Required | Description | Query Parameters / Path | Response (200/201) |
|---|---|---|---|---|---|
| **POST** | `/api/contacts` | **Yes** | Creates a new contact. | None | `ContactResponseDto` |
| **GET** | `/api/contacts` | **Yes** | Retrieves user's contacts. Supports pagination/search. | `page` (default 0), `size` (default 10), `search` (optional) | `Page<ContactResponseDto>` |
| **GET** | `/api/contacts/{id}` | **Yes** | Gets details of a single contact. | `id` (path variable) | `ContactResponseDto` |
| **PUT** | `/api/contacts/{id}` | **Yes** | Updates a contact's fields and sub-records. | `id` (path variable) | `ContactResponseDto` |
| **DELETE** | `/api/contacts/{id}` | **Yes** | Deletes a contact and cascades associations. | `id` (path variable) | `204 No Content` |
| **GET** | `/api/contacts/export` | **Yes** | Downloads a CSV of user contacts. | None | File download (`contacts.csv`) |
| **POST** | `/api/contacts/import` | **Yes** | Uploads a CSV file of contacts to import. | `file` (Multipart file) | `ImportResultDto` |
