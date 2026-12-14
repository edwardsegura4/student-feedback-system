<?php
/**
 * db.php - Database connection and shared helper functions.
 * Every other PHP file includes this file with: require_once 'db.php';
 */

// ---- Database settings (change these if your XAMPP setup is different) ----
define('DB_HOST', 'localhost');
define('DB_USER', 'root');      // default XAMPP user
define('DB_PASS', '');          // default XAMPP password is empty
define('DB_NAME', 'student_feedback_system');

// ---- Allowed values (used for validation in several files) ----
const ALLOWED_TYPES      = ['Feedback', 'Complaint'];
const ALLOWED_CATEGORIES = ['Academic', 'Facilities', 'Faculty', 'Administration', 'Student Services', 'Other'];
const ALLOWED_STATUSES   = ['Pending', 'Under Review', 'Resolved', 'Rejected'];

// Make MySQLi throw exceptions so errors never fail silently.
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

// Start the session once (stores who is logged in).
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/**
 * Send a JSON response and stop the script.
 * The frontend (JavaScript) reads this to show success/error messages.
 */
function sendJson(array $data, int $httpCode = 200): void
{
    http_response_code($httpCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

/** Shortcut for an error response. */
function sendError(string $message, int $httpCode = 400, array $extra = []): void
{
    sendJson(array_merge(['success' => false, 'message' => $message], $extra), $httpCode);
}

// ---- Connect to MySQL ----
try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    $conn->set_charset('utf8mb4');
} catch (mysqli_sql_exception $e) {
    sendError('Cannot connect to the database. Is MySQL running and is the SQL file imported?', 500);
}

/** Trim a value coming from a form. */
function clean(?string $value): string
{
    return trim($value ?? '');
}

/** Escape text so it is safe to show in HTML (helps prevent XSS). */
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

/** Only allow POST requests for actions that change data. */
function requirePost(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendError('Invalid request method.', 405);
    }
}

/** Make sure someone is logged in. Returns the session user info. */
function requireLogin(): array
{
    if (empty($_SESSION['user_id'])) {
        sendError('You must log in first.', 401, ['redirect' => 'login']);
    }
    return [
        'id'   => (int) $_SESSION['user_id'],
        'role' => $_SESSION['role'],
        'name' => $_SESSION['full_name'],
    ];
}

/** Make sure the logged-in user is an administrator. */
function requireAdmin(): array
{
    $user = requireLogin();
    if ($user['role'] !== 'admin') {
        sendError('Administrator access only.', 403);
    }
    return $user;
}
