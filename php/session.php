<?php
/**
 * session.php - Tells the frontend who is logged in.
 * Every protected HTML page calls this first (through script.js).
 * If nobody is logged in, JavaScript sends the visitor to login.html.
 */
require_once 'db.php';

if (empty($_SESSION['user_id'])) {
    sendJson(['success' => true, 'loggedIn' => false]);
}

sendJson([
    'success'  => true,
    'loggedIn' => true,
    'user'     => [
        'id'         => (int) $_SESSION['user_id'],
        'first_name' => $_SESSION['first_name'],
        'last_name'  => $_SESSION['last_name'],
        'full_name'  => $_SESSION['full_name'],
        'student_id' => $_SESSION['student_id'],
        'role'       => $_SESSION['role'],
    ],
]);
