<?php
/**
 * update-status.php - UPDATE: administrator changes the status of a submission
 * and (optionally) writes a reply that the student can read.
 *
 * POST fields: id, status, reply (optional)
 *   - If "reply" is sent, it replaces the stored reply (empty = remove it).
 *   - If "reply" is NOT sent, the existing reply is left untouched.
 *   - A submission cannot be set to "Rejected" without a reply, so the
 *     student always learns why.
 */
require_once 'db.php';
requirePost();

requireAdmin();

const MAX_REPLY_LENGTH = 1000;

$id       = (int) ($_POST['id'] ?? 0);
$status   = clean($_POST['status'] ?? '');
$hasReply = array_key_exists('reply', $_POST);
$reply    = clean($_POST['reply'] ?? '');

if ($id <= 0) {
    sendError('Invalid submission ID.', 422);
}
if (!in_array($status, ALLOWED_STATUSES, true)) {
    sendError('Invalid status value.', 422);
}
if (mb_strlen($reply) > MAX_REPLY_LENGTH) {
    sendError('The reply must be ' . MAX_REPLY_LENGTH . ' characters or fewer.', 422);
}

// Make sure the record exists (affected_rows would be 0 if nothing changed).
$check = $conn->prepare('SELECT admin_reply FROM feedback WHERE id = ?');
$check->bind_param('i', $id);
$check->execute();
$existing = $check->get_result()->fetch_assoc();
$check->close();

if (!$existing) {
    sendError('Submission not found.', 404);
}

$currentReply = (string) ($existing['admin_reply'] ?? '');
$finalReply   = $hasReply ? $reply : $currentReply;

if ($status === 'Rejected' && $finalReply === '') {
    sendError('Please write a reply explaining why this submission is rejected.', 422);
}

if ($hasReply && $reply !== $currentReply) {
    // The reply changed: store it and stamp the time (NULL when it was removed).
    $replyValue = $reply === '' ? null : $reply;
    $stmt = $conn->prepare(
        'UPDATE feedback SET status = ?, admin_reply = ?,
                replied_at = IF(? IS NULL, NULL, NOW())
         WHERE id = ?'
    );
    $stmt->bind_param('sssi', $status, $replyValue, $replyValue, $id);
} else {
    $stmt = $conn->prepare('UPDATE feedback SET status = ? WHERE id = ?');
    $stmt->bind_param('si', $status, $id);
}
$stmt->execute();
$stmt->close();

sendJson(['success' => true, 'message' => 'Submission #' . $id . ' updated (status: ' . $status . ').']);
