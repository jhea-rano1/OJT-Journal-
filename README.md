<<<<<<< HEAD
# OJT Journal Management System

A complete On-the-Job Training journal system for college students. It records daily journal entries, attendance, weekly accomplishments, learning reflections, photos, supervisor evaluations, and generates a verified OJT completion certificate.

The application is split into a React frontend and an Express + SQLite3 backend. Every screen reads and writes real SQLite3 records through the REST API. There is no hardcoded sample data in the UI.

## Technologies

- Frontend: React.js (functional components and hooks), HTML, CSS, JavaScript
- Backend: Node.js, Express.js
- Database: SQLite3
- Authentication: Express session cookies and bcrypt password hashing
- Uploads: multer
- Certificate PDF: pdfkit
- Icons: lucide-react
- Development proxy: `src/setupProxy.js`

## Features

- Student registration, session-based login using email or Student ID, and sign out
- Light, dark, and system-aware themes with a persistent user preference
- bcrypt password hashing and owner-scoped, authenticated API access
- Dashboard with real statistics, recent journals, recent attendance, progress, and completion checklist
- Student profile management with school logo upload and coordinator-managed OJT requirements
- Company information management, with initial student submission and coordinator-only later changes
- Supervisor / boss information management linked to the company
- Daily OJT journal with Draft, Submitted, and Approved states plus search and date filters
- Attendance / DTR with automatic hour computation, duplicate-date prevention, correction reasons, and accumulated totals
- Weekly accomplishment reports with status workflows and duplicate-week protection
- Learning experiences and reflections with Draft, Submitted, and Approved states
- Photo documentation with editable metadata, replacement uploads, gallery, and validated deletion
- Supervisor evaluation with six criteria and an automatically computed overall rating; evaluations are read-only for students
- Student submission and correction-request workflow for all five OJT record modules
- Supervisor/admin review of submitted records and correction requests
- Audit log for record edits, deletions, submissions, approvals, and corrections
- Official academic, requirement, placement, and completion records are read-only for students
- Journal, attendance, weekly report, and photo records become read-only after OJT completion is authorized
- Reports and summary with date filters, printable layout, and signature areas
- OJT completion verification, manual authorization, and a downloadable PDF certificate

## Project Structure

```text
AD-GROUP10/
├─ ojt-journal-api/
│  ├─ package.json
│  └─ server/
│     ├─ database/
│     │  ├─ schema.js          SQLite3 table definitions
│     │  └─ ojt.db             Created automatically on first run
│     ├─ uploads/              Uploaded photos and school logos
│     ├─ controllers/
│     │  ├─ profileController.js
│     │  ├─ companyController.js
│     │  ├─ supervisorController.js
│     │  ├─ journalController.js
│     │  ├─ attendanceController.js
│     │  ├─ weeklyReportController.js
│     │  ├─ reflectionController.js
│     │  ├─ photoController.js
│     │  ├─ evaluationController.js
│     │  ├─ dashboardController.js
│     │  ├─ reportController.js
│     │  ├─ completionController.js
│     │  └─ certificateController.js
│     ├─ routes/
│     │  ├─ profileRoutes.js
│     │  ├─ companyRoutes.js
│     │  ├─ supervisorRoutes.js
│     │  ├─ journalRoutes.js
│     │  ├─ attendanceRoutes.js
│     │  ├─ weeklyReportRoutes.js
│     │  ├─ reflectionRoutes.js
│     │  ├─ photoRoutes.js
│     │  ├─ evaluationRoutes.js
│     │  ├─ dashboardRoutes.js
│     │  ├─ reportRoutes.js
│     │  ├─ completionRoutes.js
│     │  └─ certificateRoutes.js
│     ├─ middleware/
│     │  ├─ uploadMiddleware.js
│     │  └─ errorHandler.js
│     ├─ utils/
│     │  ├─ ApiError.js
│     │  ├─ asyncHandler.js
│     │  ├─ requirements.js
│     │  ├─ student.js
│     │  └─ validate.js
│     ├─ database.js          SQLite connection and query helpers
│     └─ server.js            Express application entry point
├─ ojt-journal-app/
│  ├─ public/index.html
│  ├─ src/
│  │  ├─ components/
│  │  │  ├─ Sidebar.jsx
│  │  │  ├─ Header.jsx
│  │  │  ├─ Dashboard.jsx
│  │  │  ├─ StudentProfile.jsx
│  │  │  ├─ CompanyInfo.jsx
│  │  │  ├─ Supervisor.jsx
│  │  │  ├─ DailyJournal.jsx
│  │  │  ├─ Attendance.jsx
│  │  │  ├─ WeeklyReport.jsx
│  │  │  ├─ LearningReflections.jsx
│  │  │  ├─ PhotoDocumentation.jsx
│  │  │  ├─ SupervisorEvaluation.jsx
│  │  │  ├─ Reports.jsx
│  │  │  ├─ Certificate.jsx
│  │  │  ├─ Notification.jsx
│  │  │  ├─ ConfirmDialog.jsx
│  │  │  ├─ Modal.jsx
│  │  │  ├─ Loader.jsx
│  │  │  └─ PageHeader.jsx
│  │  ├─ hooks/useDebounce.js
│  │  ├─ services/api.js
│  │  ├─ utils/format.js
│  │  ├─ setupProxy.js
│  │  ├─ App.jsx
│  │  ├─ App.css
│  │  ├─ index.css
│  │  ├─ main.jsx
│  │  └─ index.js
│  └─ package.json
└─ README.md
```

## Installation

Dependencies are already installed in this workspace. To install from scratch:

```bash
cd ojt-journal-api
npm install

cd ../ojt-journal-app
npm install
```

Authentication backend files:
- `server/controllers/authController.js`
- `server/routes/authRoutes.js`
- `server/middleware/authMiddleware.js`
- `server/routes/uploadRoutes.js`

Authentication frontend files:
- `src/context/AuthContext.jsx`
- `src/components/auth/Login.jsx`
- `src/components/auth/Register.jsx`
- `src/components/auth/AuthShell.jsx`

The backend `package.json` includes `express`, `cors`, `sqlite3`, `multer`, `pdfkit`, and `dotenv`. The frontend uses `react`, `react-dom`, `react-router-dom`, and `react-scripts`.

## Running the Application

Use two terminals.

Terminal 1 - backend:

```bash
cd ojt-journal-api
npm start
```

The API runs at `http://localhost:5000`.

Terminal 2 - frontend:

```bash
cd ojt-journal-app
npm start
```

The React application runs at `http://localhost:3000`. `src/setupProxy.js` forwards `/api` and `/uploads` to the Express server, so the frontend and API work together in development.

Optional production preview:

```bash
cd ojt-journal-app
npm run build
cd ../ojt-journal-api
npm start
```

When `ojt-journal-app/build` exists, `server.js` serves the compiled React app at `http://localhost:5000`.

## First-Time Setup

1. Open `http://localhost:3000` or `http://localhost:5000`.
2. Select **Create one** on the login screen and register a student account.
3. Sign in with the registered email or Student ID and password.
4. Update the academic and OJT details in Student Profile.
5. Add Company Information, including the supervisor.
6. Start recording attendance and daily journal entries.
7. Add weekly reports, reflections, photos, and evaluations.

All records are stored in `ojt-journal-api/server/database/ojt.db` and remain after restarting the server. Each OJT record is associated with the authenticated student's `student_id`, and API access is scoped to that account.

For local development, add a `SESSION_SECRET` in `ojt-journal-api/.env` (see `.env.example`). Use a long random value and set `SESSION_COOKIE_SECURE=true` when serving the application over HTTPS.

## SQLite3 Tables

### `students`

Stores the student profile and OJT requirements.

Key fields: `id`, `full_name`, `student_id`, `email`, `password_hash`, `role`, `course`, `year_level`, `school_name`, `contact_number`, `school_logo`, `required_hours`, `required_journal_entries`, `required_weekly_reports`, `ojt_start_date`, `ojt_end_date`, `completion_status`, `completion_date`, `authorized_by`.

`student_id` and `email` are unique. Passwords are stored only as bcrypt hashes. Public registration always creates the `student` role. Completion status is `in_progress` by default and must be changed through the authorization endpoint.

### `companies`

One company per student (`student_id` unique foreign key).

Fields: `company_name`, `company_address`, `company_background`, `department`.

### `supervisors`

One supervisor per student (`student_id` unique foreign key), linked to the company profile.

Fields: `supervisor_name`, `position`, `department`, `company_name`, `contact_number`, `email`.

### `journals`

Daily OJT journal records.

Fields: `entry_date`, `assigned_tasks`, `activities_performed`, `skills_learned`, `challenges`, `solutions`, `reflection`, `status`, `submitted_at`, `approved_at`.

### `attendance`

Daily time records with a unique constraint on `(student_id, date)`.

Fields: `date`, `time_in`, `time_out`, `total_hours`. Total hours are computed by the backend from time in and time out. Break time is not deducted.

### `weekly_reports`

Weekly accomplishment reports with a unique constraint on `(student_id, week_number)`.

Fields: `week_number`, `start_date`, `end_date`, `tasks_completed`, `skills_acquired`, `challenges`, `reflection`.

### `reflections`

Learning experiences and personal reflections.

Fields: `date`, `new_skills`, `knowledge_gained`, `challenges`, `areas_for_improvement`, `personal_reflection`, `status`, `submitted_at`, `approved_at`.

### `photos`

Uploaded activity photos and file metadata.

Fields: `caption`, `description`, `activity_date`, `file_path`, `original_name`, `mime_type`, `file_size`, `uploaded_at`, `status`, `submitted_at`, `approved_at`.

### `correction_requests`

Tracks student requests to change submitted or approved records.

Fields: `student_id`, `record_type`, `record_id`, `reason`, `requested_changes`, `request_status` (`pending`, `approved`, or `rejected`), `reviewed_by`, `reviewer_name`, `review_comment`, `created_at`, `reviewed_at`.

### `audit_logs`

Stores an audit trail for important record changes.

Fields: `student_id`, `record_type`, `record_id`, `action`, `previous_values`, `updated_values`, `performed_by`, `performed_by_name`, `reason`, `created_at`.

### `evaluations`

Supervisor evaluations.

Fields: `evaluation_date`, six criteria ratings from 1 to 5 (`work_performance`, `attendance_punctuality`, `communication_skills`, `teamwork_cooperation`, `technical_skills`, `work_attitude`), `overall_rating`, `supervisor_comments`.

The backend computes `overall_rating` as the average of the six criteria.

Foreign keys are enabled with `PRAGMA foreign_keys = ON`. All SQL statements use parameter binding.

## API Endpoints

Base URL: `http://localhost:5000/api`

Errors return JSON: `{ "message": "Explanation of the problem" }`. Except for registration, login, the session check, and the health endpoint, every API route requires an authenticated session cookie and returns HTTP 401 otherwise.

Student accounts have restricted write access. Official academic information, required OJT hours and report counts, OJT dates, company and supervisor updates, evaluations, completion status, and certificate authorization are protected by backend role and record-state checks. Journal, attendance, weekly report, and photo records become read-only once OJT completion is authorized.

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Create a Student account; role input is ignored and forced to `student` |
| POST | `/auth/login` | Sign in with `identifier` (email or Student ID), `password`, and optional `remember` |
| GET | `/auth/me` | Return the signed-in student or `{ "user": null }` |
| POST | `/auth/logout` | Destroy the current session and clear the cookie |

### Profile

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/profile` | Get the authenticated student's profile |
| POST | `/profile` | Reserved; profiles are created through registration |
| PUT | `/profile` | Update personal/contact details; official fields are locked for students |
| POST | `/profile/logo` | Upload a school logo (`multipart/form-data`, field `logo`) |

### Company and Supervisor

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/company` | Get company information with linked supervisor fields |
| POST | `/company` | Create company information |
| PUT | `/company` | Update company and linked supervisor fields |
| GET | `/supervisors` | Get the supervisor record |
| POST | `/supervisors` | Create a supervisor record |
| PUT | `/supervisors` | Update the supervisor record |

### Daily Journal

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/journals?search=&from=&to=` | List and filter journal entries |
| GET | `/journals/:id` | Get one journal entry |
| POST | `/journals` | Create a journal entry |
| PUT | `/journals/:id` | Update a journal entry |
| DELETE | `/journals/:id` | Delete a journal entry |

### Attendance

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/attendance?search=&from=&to=` | List attendance records |
| POST | `/attendance` | Create a record and calculate total hours |
| PUT | `/attendance/:id` | Update a record and recalculate hours |
| DELETE | `/attendance/:id` | Delete an attendance record |

A second record for the same student and date returns HTTP 409.

### Weekly Reports

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/weekly-reports?search=&from=&to=` | List and filter weekly reports |
| GET | `/weekly-reports/:id` | Get one weekly report |
| POST | `/weekly-reports` | Create a weekly report |
| PUT | `/weekly-reports/:id` | Update a weekly report |
| DELETE | `/weekly-reports/:id` | Delete a weekly report |

### Reflections

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/reflections?search=&from=&to=` | List and search reflections |
| GET | `/reflections/:id` | Get one reflection |
| POST | `/reflections` | Create a reflection |
| PUT | `/reflections/:id` | Update a reflection |
| DELETE | `/reflections/:id` | Delete a reflection |

### Photos

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/photos?search=&from=&to=` | List and filter photo records |
| POST | `/photos` | Upload a photo (`multipart/form-data`: `photo`, `caption`, `description`, `activity_date`) |
| PUT | `/photos/:id` | Edit photo metadata and optionally replace the image (`multipart/form-data`) |
| DELETE | `/photos/:id` | Delete a draft photo record and its file with a reason |

Allowed types are JPG, PNG, WEBP, and GIF. The maximum upload size is 5 MB. Files are stored in `ojt-journal-api/server/uploads` and served through the authenticated `/uploads/:filename` route, which allows only the owning student to retrieve a file.

### Evaluations

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/evaluations` | List the authenticated student's evaluations |
| GET | `/evaluations/:id` | Get one evaluation |
| POST | `/evaluations` | Create an evaluation (admin or supervisor only) |
| PUT | `/evaluations/:id` | Update an evaluation (admin or supervisor only) |
| DELETE | `/evaluations/:id` | Delete an evaluation (admin only) |

### Dashboard and Reports

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/dashboard` | Dashboard statistics, recent entries, progress, requirements |
| GET | `/reports/summary?from=&to=` | Consolidated report data filtered by date |

### Record Workflow and Corrections

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/workflow/:recordType/:id/submit` | Submit an owned draft record (journal, attendance, weekly_report, reflection, photo) |
| GET | `/workflow/submitted` | List submitted records for review (admin/supervisor only) |
| PUT | `/workflow/:recordType/:id/review` | Approve or return a submitted record (admin/supervisor only) |
| GET | `/corrections` | List correction requests (students see their own; staff see assigned students) |
| POST | `/corrections` | Request correction for an owned submitted or approved record |
| PUT | `/corrections/:id/review` | Approve or reject a correction request (admin/supervisor only) |
| GET | `/audit-logs` | List audit entries (admin/supervisor only) |

Record statuses are `draft`, `submitted`, and `approved`. Students may edit or delete only their own draft records. Submitted and approved records are read-only until an authorized correction makes the record a draft again.

Supervisor accounts are matched to students through the `supervisors.email` field. Admin accounts can review all students. Public registration continues to create Student accounts only.

### Completion and Certificate

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/completion` | Requirement status, completed hours, authorization state |
| PUT | `/completion` | Authorize completion (admin or supervisor only) |
| DELETE | `/completion` | Revoke completion authorization (admin only) |
| GET | `/certificate` | Preview the PDF certificate (inline) |
| GET | `/certificate?download=1` | Download the PDF certificate as an attachment |

The certificate endpoint returns HTTP 403 when requirements are not met or completion is not authorized. Reaching the required hours never marks the OJT complete automatically.

### Health Check

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Returns `{ "status": "ok" }` when the API is running |

## Main React Components

- `Sidebar.jsx`: sidebar navigation and responsive menu state
- `Header.jsx`: page context, signed-in student, account menu, and sign out
- `auth/Login.jsx` and `auth/Register.jsx`: session login and student registration
- `context/AuthContext.jsx`: session bootstrap, current user, login, logout, and user refresh
- `Dashboard.jsx`: statistics cards, progress, completion checklist, recent records
- `StudentProfile.jsx`: create/edit profile, requirement settings, school logo upload
- `CompanyInfo.jsx`: company details and linked supervisor fields
- `Supervisor.jsx`: dedicated supervisor record management
- `DailyJournal.jsx`: journal form, filters, table, detail modal, CRUD actions
- `Attendance.jsx`: time-in/time-out form with live hour calculation and attendance history
- `WeeklyReport.jsx`: weekly report form, search, filter, detail view, CRUD actions
- `LearningReflections.jsx`: reflection cards with CRUD
- `PhotoDocumentation.jsx`: upload form, image preview, gallery, viewing, deletion
- `SupervisorEvaluation.jsx`: six rating fields, automatic overall rating, results table
- `Reports.jsx`: consolidated summary, date filters, print-friendly layout
- `Certificate.jsx`: requirement checklist, authorization form, PDF preview/download
- Shared components: toasts, confirmation dialog, modal, loader, page header

`services/api.js` is the single place that talks to the Express API. It sends session cookies with every request, builds query strings, sends JSON, uploads files, and converts failed responses into readable error messages.

## How the Certificate Works

A certificate can be generated only when all of these are true:

1. Accumulated attendance hours are at least `required_hours`.
2. Journal entries are at least `required_journal_entries`.
3. Weekly reports are at least `required_weekly_reports`.
4. The student explicitly authorized completion on the OJT Certificate page.

The authorization form records `authorized_by` and `completion_date`. The generated PDF includes the school name and optional logo, student details, company, total rendered hours, training period, supervisor name and position, issue date, certificate number, and signature lines for the school representative and company supervisor.

## Testing Checklist

### Authentication

1. Open a protected URL while signed out and confirm the app redirects to Login; after signing in, it returns to the requested page.
2. Register with valid information and confirm the success message and Login redirect.
3. Test missing fields, invalid email, short password, and mismatched passwords.
4. Try registering with an existing email and with an existing Student ID; both should be rejected.
5. Sign in with email, then sign out and sign in with Student ID.
6. Confirm a wrong password displays a clear error.
7. Sign out and verify that protected API requests return HTTP 401.
8. Create records in two student accounts and confirm each account only sees its own journals, attendance, uploads, reports, and certificate.

### Profile and Company

1. Open Student Profile and submit the form. A success toast appears and the record remains after refreshing.
2. Edit the contact number and save. Reload the page and confirm the change persisted.
3. Try submitting without Full Name or Student ID. A validation message is displayed.
4. Add Company Information. Check that the supervisor fields are linked to the Supervisor page.
5. Edit the supervisor on either page and confirm the change appears in both places.

### Journal

1. Create an entry with a date, assigned tasks, and activities performed. It is saved as a draft.
2. Edit the draft, submit it, and confirm that Edit/Delete controls disappear.
3. Use Request Correction on the submitted entry, then review it from a supervisor/admin account.
4. Approve the correction and confirm the student can revise the resulting draft.
5. Submit the revised entry and approve it from the submitted-records review table.
6. Verify that the record is now Approved and read-only.
7. Use the search box, date filters, and View action to confirm existing functionality still works.

### Journal (legacy search and deletion checks)

1. Create an entry with a date, assigned tasks, and activities performed.
2. Use the search box to search a skill or challenge.
3. Apply From and To date filters.
4. Open View to see all fields.
5. Edit the entry and verify the updated text.
6. Delete the entry and confirm the confirmation dialog blocks accidental deletion.

### Attendance

1. Record a date with Time In `08:00` and Time Out `17:00`. The preview and saved Total Hours should be `9.00`.
2. Try the same date again. The API returns a duplicate-date error and the UI displays it.
3. Try Time In `17:00` and Time Out `08:00`. The form is blocked and the API also rejects it.
4. Edit the record to `16:30` and verify `8.50` hours.
5. Confirm the dashboard total training hours update.

### Weekly Reports

1. Create Week 1 with a date range and completed tasks.
2. Try to create another Week 1. A duplicate week error is shown.
3. Edit the report, then delete it after confirming the dialog.
4. Search by week number or report text and filter by date.

### Reflections and Photos

1. Add a reflection with a date and personal reflection, then edit and delete it.
2. Upload a JPG or PNG with a caption and activity date. It appears in the gallery.
3. Try a file larger than 5 MB or a non-image file and confirm it is rejected.
4. Open a photo to view its metadata and delete it. The image file is also removed from `server/uploads`.

### Evaluation

1. Add an evaluation with all six ratings.
2. Confirm the overall rating equals the average of the six values.
3. View the full criteria breakdown, edit the evaluation, and delete it.
4. Try an evaluation without a rating to confirm validation.

### Dashboard and Reports

1. Confirm the dashboard totals match the saved journals, attendance days, and training hours.
2. Open Reports and apply a date range. The tables and totals must change.
3. Click Print Report. The sidebar, toolbar, and buttons disappear and only the printable report remains.
4. Use the browser's print dialog to print or save as PDF.

### Certificate

For a quick demonstration, temporarily set required hours to a small value (for example `8`), required journal entries to `1`, and required weekly reports to `1` in Student Profile. Add the matching records, then open OJT Certificate.

1. Before requirements are complete, the preview shows the locked state and the API returns HTTP 403.
2. Once requirements are complete, the authorization form appears.
3. Enter the authorizing supervisor name and completion date, then click Mark OJT as Completed.
4. The certificate preview unlocks. Use Open and Print for the PDF viewer and Download PDF for the file.
5. Revoke Authorization returns the OJT to `in_progress` and locks the certificate again.
6. If the OJT is completed but requirements are later made stricter, the certificate remains blocked until the requirements are satisfied again.

## Troubleshooting

- Ports already in use: stop the process using port `3000` or `5000`, or change `PORT` for the API with an `.env` file in `ojt-journal-api` (`PORT=5001`) and update `src/setupProxy.js`.
- "Cannot reach the server": make sure the Express API is running before opening feature pages.
- SQLite3 install errors: run `npm install` again inside `ojt-journal-api`. The project uses the prebuilt SQLite3 binding.
- Login or session failures: confirm the API is running, cookies are enabled, and `SESSION_SECRET` is configured. Restarting the API clears in-memory sessions, so sign in again after a restart.
- Reset all data: stop the API, delete `ojt-journal-api/server/database/ojt.db` and the files in `ojt-journal-api/server/uploads`, then start the API again. The tables are recreated automatically. All accounts and OJT records will be removed.
- If the frontend shows an old build, run `npm run build` again inside `ojt-journal-app` and restart the API.
=======
# OJT-Journal-
>>>>>>> 4a70373129d261051bcdd0488c2131b077915907
