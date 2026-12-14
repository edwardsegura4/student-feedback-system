<?php
/**
 * login.php - Checks the email/Student ID and password, then starts the session.
 */
require_once 'db.php';
requirePost();

$identifier = clean($_POST['identifier'] ?? '');   // email OR student ID
$password   = $_POST['password'] ?? '';

if ($identifier === '' || $password === '') {
    sendError('Please enter your email or Student ID and your password.', 422);
}

// Find the user by email or Student ID (prepared statement prevents SQL injection).
$stmt = $conn->prepare('SELECT id, last_name, first_name, student_id, password, role FROM users WHERE email = ? OR student_id = ? LIMIT 1');
$stmt->bind_param('ss', $identifier, $identifier);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
$stmt->close();

// password_verify() compares the typed password with the stored hash.
// The same message is used for both cases so attackers cannot tell which part was wrong.
if (!$user || !password_verify($password, $user['password'])) {
    sendError('Incorrect email/Student ID or password.', 401);
}

// Create a fresh session ID (protects against session fixation) and store the user.
session_regenerate_id(true);
$_SESSION['user_id']    = (int) $user['id'];
$_SESSION['first_name'] = $user['first_name'];
$_SESSION['last_name']  = $user['last_name'];
$_SESSION['full_name']  = $user['first_name'] . ' ' . $user['last_name'];   // used for display
$_SESSION['student_id'] = $user['student_id'];
$_SESSION['role']       = $user['role'];

// Send the user to the right dashboard for their role.
$redirect = $user['role'] === 'admin' ? 'admin' : 'dashboard';

sendJson(['success' => true, 'message' => 'Login successful. Redirecting...', 'redirect' => $redirect]);
