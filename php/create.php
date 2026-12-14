<?php
/**
 * create.php - CREATE: saves a new feedback/complaint for the logged-in student.
 */
require_once 'db.php';
requirePost();

$user = requireLogin();
if ($user['role'] !== 'student') {
    sendError('Only students can submit feedback or complaints.', 403);
}

$title       = clean($_POST['title'] ?? '');
$type        = clean($_POST['type'] ?? '');
$category    = clean($_POST['category'] ?? '');
$description = clean($_POST['description'] ?? '');

// ---- Validation ----
$errors = [];
if ($title === '' || $type === '' || $category === '' || $description === '') {
    $errors[] = 'All fields are required.';
} else {
    if (mb_strlen($title) < 5 || mb_strlen($title) > 150) {
        $errors[] = 'Title must be 5 to 150 characters.';
    }
    if (!in_array($type, ALLOWED_TYPES, true)) {
        $errors[] = 'Invalid submission type.';
    }
    if (!in_array($category, ALLOWED_CATEGORIES, true)) {
        $errors[] = 'Invalid category.';
    }
    if (mb_strlen($description) < 10 || mb_strlen($description) > 2000) {
        $errors[] = 'Description must be 10 to 2000 characters.';
    }
}
if ($errors) {
    sendError(implode(' ', $errors), 422, ['errors' => $errors]);
}

// ---- Insert (status defaults to Pending, created_at is automatic) ----
$stmt = $conn->prepare('INSERT INTO feedback (user_id, title, type, category, description) VALUES (?, ?, ?, ?, ?)');
$stmt->bind_param('issss', $user['id'], $title, $type, $category, $description);
$stmt->execute();
$newId = $stmt->insert_id;
$stmt->close();

sendJson([
    'success'  => true,
    'message'  => 'Your ' . strtolower($type) . ' was submitted successfully (ID #' . $newId . ').',
    'id'       => $newId,
    'redirect' => 'submissions',
]);
