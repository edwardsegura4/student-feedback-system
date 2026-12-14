<?php
/**
 * register.php - Creates a new student account.
 * Receives form data by POST and answers with JSON.
 */
require_once 'db.php';
requirePost();

// 1. Read and clean the form values.
$lastName        = clean($_POST['last_name'] ?? '');
$firstName       = clean($_POST['first_name'] ?? '');
$studentId       = clean($_POST['student_id'] ?? '');
$email           = strtolower(clean($_POST['email'] ?? ''));
$courseYear      = clean($_POST['course_year'] ?? '');
$password        = $_POST['password'] ?? '';
$confirmPassword = $_POST['confirm_password'] ?? '';

// 2. Validate. Collect every problem so the user sees them all at once.
$errors = [];

if ($lastName === '' || $firstName === '' || $studentId === '' || $email === '' || $courseYear === '' || $password === '' || $confirmPassword === '') {
    $errors[] = 'All fields are required.';
} else {
    // Names: letters, spaces, dots, apostrophes and dashes only (2-60 characters).
    $namePattern = "/^[\\p{L}][\\p{L} .'\\-]{1,59}$/u";
    if (!preg_match($namePattern, $lastName)) {
        $errors[] = 'Last name must be 2 to 60 characters (letters, spaces, . \' - only).';
    }
    if (!preg_match($namePattern, $firstName)) {
        $errors[] = 'First name must be 2 to 60 characters (letters, spaces, . \' - only).';
    }
    if (!preg_match('/^[A-Za-z0-9\-]{3,30}$/', $studentId)) {
        $errors[] = 'Student ID may only contain letters, numbers and dashes (3-30 characters).';
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 120) {
        $errors[] = 'Please enter a valid email address.';
    }
    if (mb_strlen($courseYear) > 60) {
        $errors[] = 'Course and year level is too long (max 60 characters).';
    }
    if (strlen($password) < 8) {
        $errors[] = 'Password must be at least 8 characters.';
    }
    if ($password !== $confirmPassword) {
        $errors[] = 'Password and confirm password do not match.';
    }
}

if ($errors) {
    sendError(implode(' ', $errors), 422, ['errors' => $errors]);
}

// 3. Check that Student ID and email are not already used (prepared statement).
$check = $conn->prepare('SELECT student_id, email FROM users WHERE student_id = ? OR email = ?');
$check->bind_param('ss', $studentId, $email);
$check->execute();
$existing = $check->get_result();
while ($row = $existing->fetch_assoc()) {
    if (strcasecmp($row['student_id'], $studentId) === 0) {
        $errors[] = 'That Student ID is already registered.';
    }
    if (strcasecmp($row['email'], $email) === 0) {
        $errors[] = 'That email address is already registered.';
    }
}
$check->close();

if ($errors) {
    sendError(implode(' ', array_unique($errors)), 409);
}

// 4. Hash the password and save the new student.
$hash = password_hash($password, PASSWORD_DEFAULT);
$role = 'student';

try {
    $insert = $conn->prepare(
        'INSERT INTO users (last_name, first_name, student_id, email, course_year, password, role) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $insert->bind_param('sssssss', $lastName, $firstName, $studentId, $email, $courseYear, $hash, $role);
    $insert->execute();
    $insert->close();
} catch (mysqli_sql_exception $ex) {
    // Duplicate key error (1062) can still happen if two people register at the same moment.
    if ($ex->getCode() === 1062) {
        sendError('Student ID or email is already registered.', 409);
    }
    sendError('Could not create your account. Please try again.', 500);
}

sendJson(['success' => true, 'message' => 'Registration successful! You can now log in.', 'redirect' => 'login']);
