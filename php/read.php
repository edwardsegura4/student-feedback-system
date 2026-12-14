<?php
/**
 * read.php - READ: returns submissions as JSON.
 *   Students  -> only their own records.
 *   Admins    -> all records (with optional search and filters).
 * Optional GET parameters: id, search, type, category, status
 */
require_once 'db.php';

$user = requireLogin();

// Build the query step by step. Only "?" placeholders are used for values.
$sql = 'SELECT f.id, f.user_id, f.title, f.type, f.category, f.description, f.status, f.admin_reply, f.replied_at,
               f.created_at, f.updated_at, CONCAT(u.first_name, CHAR(32), u.last_name) AS full_name, u.student_id
        FROM feedback f
        JOIN users u ON u.id = f.user_id
        WHERE 1=1';
$types  = '';
$params = [];

// Students can only ever see their own records.
if ($user['role'] !== 'admin') {
    $sql     .= ' AND f.user_id = ?';
    $types   .= 'i';
    $params[] = $user['id'];
}

// Single record lookup (used by the edit form and the details view).
if (isset($_GET['id']) && $_GET['id'] !== '') {
    $sql     .= ' AND f.id = ?';
    $types   .= 'i';
    $params[] = (int) $_GET['id'];
}

// Search (title, description, student name, student ID).
$search = clean($_GET['search'] ?? '');
if ($search !== '') {
    $sql .= ' AND (f.title LIKE ? OR f.description LIKE ? OR CONCAT(u.first_name, CHAR(32), u.last_name) LIKE ? OR CONCAT(u.last_name, CHAR(32), u.first_name) LIKE ? OR u.student_id LIKE ?)';
    $like = '%' . $search . '%';
    $types .= 'sssss';
    array_push($params, $like, $like, $like, $like, $like);
}

// Filters: only applied when the value is in the allowed list.
$type = clean($_GET['type'] ?? '');
if (in_array($type, ALLOWED_TYPES, true)) {
    $sql .= ' AND f.type = ?';
    $types .= 's';
    $params[] = $type;
}
$category = clean($_GET['category'] ?? '');
if (in_array($category, ALLOWED_CATEGORIES, true)) {
    $sql .= ' AND f.category = ?';
    $types .= 's';
    $params[] = $category;
}
$status = clean($_GET['status'] ?? '');
if (in_array($status, ALLOWED_STATUSES, true)) {
    $sql .= ' AND f.status = ?';
    $types .= 's';
    $params[] = $status;
}

$sql .= ' ORDER BY f.created_at DESC, f.id DESC';

$stmt = $conn->prepare($sql);
if ($params) {
    $stmt->bind_param($types, ...$params);
}
$stmt->execute();
$records = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

sendJson(['success' => true, 'role' => $user['role'], 'count' => count($records), 'records' => $records]);
