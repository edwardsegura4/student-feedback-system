<?php
/**
 * delete.php - DELETE: removes one submission.
 *   Students can only delete their own records.
 *   Administrators can delete any record.
 * The JavaScript confirmation happens before this file is called.
 */
require_once 'db.php';
requirePost();

$user = requireLogin();
$id   = (int) ($_POST['id'] ?? 0);

if ($id <= 0) {
    sendError('Invalid submission ID.', 422);
}

if ($user['role'] === 'admin') {
    $stmt = $conn->prepare('DELETE FROM feedback WHERE id = ?');
    $stmt->bind_param('i', $id);
} else {
    // The "AND user_id = ?" part stops a student deleting someone else's record.
    $stmt = $conn->prepare('DELETE FROM feedback WHERE id = ? AND user_id = ?');
    $stmt->bind_param('ii', $id, $user['id']);
}
$stmt->execute();
$deleted = $stmt->affected_rows;
$stmt->close();

if ($deleted === 0) {
    sendError('Submission not found or you do not have permission to delete it.', 404);
}

sendJson(['success' => true, 'message' => 'Submission #' . $id . ' was deleted successfully.']);
