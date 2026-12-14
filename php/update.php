<?php
/**
 * update.php - UPDATE: lets a student edit their own submission,
 * but only while its status is still "Pending".
 */
require_once 'db.php';
requirePost();

$user = requireLogin();
if ($user['role'] !== 'student') {
    sendError('Only students can edit their submissions. Admins can change the status instead.', 403);
}

$id          = (int) ($_POST['id'] ?? 0);
$title       = clean($_POST['title'] ?? '');
$type        = clean($_POST['type'] ?? '');
$category    = clean($_POST['category'] ?? '');
$description = clean($_POST['description'] ?? '');

if ($id <= 0) {
    sendError('Invalid submission ID.', 422);
}

// ---- Validation (same rules as when creating) ----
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

// ---- Authorization: the record must belong to this student ----
$check = $conn->prepare('SELECT status FROM feedback WHERE id = ? AND user_id = ?');
$check->bind_param('ii', $id, $user['id']);
$check->execute();
$record = $check->get_result()->fetch_assoc();
$check->close();

if (!$record) {
    sendError('Submission not found or you do not have permission to edit it.', 404);
}
if ($record['status'] !== 'Pending') {
    sendError('Only submissions with the status "Pending" can be edited.', 403);
}

// ---- Update (the WHERE clause repeats the safety checks) ----
$stmt = $conn->prepare(
    "UPDATE feedback SET title = ?, type = ?, category = ?, description = ?
     WHERE id = ? AND user_id = ? AND status = 'Pending'"
);
$stmt->bind_param('ssssii', $title, $type, $category, $description, $id, $user['id']);
$stmt->execute();
$stmt->close();

sendJson(['success' => true, 'message' => 'Submission updated successfully.', 'redirect' => 'submissions']);
