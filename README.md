# Student Feedback and Complaint Management System

A web application where students register, log in, submit feedback or complaints, and track their status. Administrators review all submissions, update statuses, and manage records. Built with plain HTML, CSS, JavaScript, PHP and MySQL for a PHP/MySQL CRUD course project.

## 1. Project Overview

| Role | What they can do |
|------|------------------|
| **Student** | Register, log in, submit feedback/complaints, view their own submissions, edit a submission while it is *Pending*, delete their own submissions. |
| **Administrator** | Log in, view all submissions, search and filter them, view details, change status, **reply to the student (required when rejecting)**, delete records. |

## 2. Technologies Used

- HTML5 (page structure)
- CSS3 (styling, responsive layout)
- JavaScript (validation, notifications, search/filter, delete confirmation)
- PHP with MySQLi and prepared statements (backend and CRUD)
- MySQL / MariaDB (database)
- XAMPP (Apache + MySQL on localhost)

No frameworks are used.

## 3. System Requirements

- Windows, macOS or Linux
- XAMPP with PHP 7.4 or newer (PHP 8.x recommended)
- A modern browser (Chrome, Edge, Firefox)

## 4. Installation (XAMPP)

1. Install XAMPP from https://www.apachefriends.org
2. Open the **XAMPP Control Panel** and click **Start** next to **Apache** and **MySQL**.
3. Copy the whole `student-feedback-system` folder into XAMPP's web folder:
   - Windows: `C:\xampp\htdocs\student-feedback-system`
   - macOS: `/Applications/XAMPP/htdocs/student-feedback-system`
   - Linux: `/opt/lampp/htdocs/student-feedback-system`

   The final result should look like `htdocs/student-feedback-system/index.html`.

## 5. Database Import

1. Open **http://localhost/phpmyadmin** in your browser.
2. Click the **Import** tab.
3. Click **Choose File** and select `database/student_feedback.sql`.
4. Click **Import** (at the bottom).

**Upgrading from an older version** (one that had a single "full name" column): in phpMyAdmin, click the `student_feedback_system` database, choose **Operations → Drop the database**, then import the SQL file again. The `users` table now stores `last_name` and `first_name` separately.

**Already imported the previous version and want to keep your data?** Run `database/add_admin_reply.sql` in the phpMyAdmin **SQL** tab. It adds the `admin_reply` and `replied_at` columns to the `feedback` table.

The file creates the database `student_feedback_system`, the `users` and `feedback` tables, and a default administrator account. You do not need to create the database yourself.

## 6. Database Connection Configuration

Connection settings are in `php/db.php`:

```php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');   // default XAMPP user
define('DB_PASS', '');       // default XAMPP password is empty
define('DB_NAME', 'student_feedback_system');
```

If you set a MySQL password, change `DB_PASS` here.

## 7. How to Run

Open **http://localhost/student-feedback-system/** in your browser.

The whole interface is one file, `index.html`. Its "pages" (landing, login, register, dashboards, forms) are sections that `js/script.js` shows one at a time, based on the text after the `#` in the address, for example `index.html#login` or `index.html#dashboard`.

Always use the `http://localhost/...` address. Opening `index.html` by double-clicking will not work because PHP only runs through Apache.

## 8. Default Administrator Account

| Field | Value |
|-------|-------|
| Email | `admin@school.edu` |
| Student ID | `ADMIN001` |
| Password | `Admin@12345` |

**Change this password before real use.** To set a new one:

1. Generate a hash. Create a temporary file `hash.php` in the project folder containing:
   ```php
   <?php echo password_hash('YourNewPassword', PASSWORD_DEFAULT);
   ```
   Open `http://localhost/student-feedback-system/hash.php`, copy the output, then **delete `hash.php`**.
2. In phpMyAdmin open the `users` table, edit the admin row, and paste the hash into the `password` column.

Student accounts are always created with the `student` role. Administrators can only be added directly in the database.

## 8b. Testing Checklist (for your demonstration)

1. Register a new student account (try a duplicate email to see the error message).
2. Log in as the student. You land on the student dashboard.
3. Submit a feedback and a complaint.
4. Open **My Submissions**: both appear with status *Pending*.
5. Click **Edit**, change the title, save. Confirm the change shows.
6. Log out, log in as admin (`admin@school.edu`).
7. Use search and filters; click **View**; change a status to *Under Review*.
8. As the admin, click **View**, set the status to *Rejected*, try to save with an empty reply (it is refused), then write a reason and save. Also try *Resolved* with a short note.
8b. Log in as the student again: the status changed, **Edit** is gone, and the reply shows in **Admin Response**.
9. Delete a submission (confirm the pop-up). Check phpMyAdmin: the row is gone.
10. While logged in as a student, change the address to `index.html#admin`: you are redirected back to the student dashboard.

## 9. Main Features Explained

- **Registration** (`php/register.php`): asks for Last Name and First Name separately, validates every field, checks that Student ID and email are unique, hashes the password with `password_hash()`.
- **Login** (`php/login.php`): finds the user by email or Student ID, checks the password with `password_verify()`, starts a PHP session and redirects by role.
- **Logout** (`php/logout.php`): clears and destroys the session.
- **Create** (`php/create.php`): saves a new submission with status *Pending* and an automatic date.
- **Read** (`php/read.php`): students get only their own rows; admins get all rows, with optional search and filters.
- **Update** (`php/update.php`): students can edit only their own *Pending* submissions. (`php/update-status.php`): admins change the status and can write a reply. A submission cannot be *Rejected* without a reply, so the student always sees why. The student sees the reply in the **Admin Response** column of My Submissions.
- **Delete** (`php/delete.php`): JavaScript asks for confirmation first; the query includes `user_id` so a student cannot delete another student's record.
- **Dashboards** (`php/stats.php`): counts for students and administrators.
- **Single-page interface** (`index.html` + `js/script.js`): one HTML file holds every view. The script asks `php/session.php` who is logged in each time the view changes and redirects if the visitor is not allowed to see that view. The PHP data files also check the session and role, so data cannot be reached without logging in.

### Security measures

- Prepared statements on every query (prevents SQL injection)
- `password_hash()` / `password_verify()` for passwords
- Server-side validation of all inputs, in addition to JavaScript validation
- Output escaping (`escapeHtml()` in JavaScript) to reduce XSS risk
- Role checks on every backend file (student vs. administrator)

## 10. Folder Structure

```
student-feedback-system/
├── index.html              The ONLY HTML file (all pages/views)
├── logo.png                University logo (landing page, login, register, sidebar)
├── css/style.css           All styles
├── js/script.js            All frontend JavaScript (view switching, forms, tables)
├── php/                    Backend (db, auth, CRUD, stats)
├── database/student_feedback.sql
├── database/add_admin_reply.sql   Upgrade script for databases imported before admin replies existed
└── README.md
```

Views inside `index.html`: `#landing`, `#login`, `#register`, `#dashboard`, `#submit` (and `#submit/ID` to edit), `#submissions`, `#admin`.

## 11. Troubleshooting

| Problem | Fix |
|---------|-----|
| "Cannot connect to the database" | Start MySQL in XAMPP; make sure you imported the SQL file; check `php/db.php`. |
| Page shows PHP code or nothing happens | Use `http://localhost/student-feedback-system/`, not a `file://` path. |
| Page looks stuck after an update | Press Ctrl + F5 to reload the CSS and JavaScript. |
| "Could not reach the server" message | Start Apache in XAMPP. |
| Port 80 or 3306 already in use | Stop the other program (e.g. Skype, another MySQL) or change the port in XAMPP. |
