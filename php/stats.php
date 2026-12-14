<?php
/**
 * stats.php - Counts shown on the dashboards.
 *   Students get counts for their own submissions.
 *   Administrators get system-wide counts.
 */
require_once 'db.php';

$user = requireLogin();

if ($user['role'] === 'admin') {
    $students = (int) $conn->query("SELECT COUNT(*) AS c FROM users WHERE role = 'student'")->fetch_assoc()['c'];

    $row = $conn->query(
        "SELECT COUNT(*) AS total,
                COALESCE(SUM(type = 'Feedback'), 0)       AS feedback,
                COALESCE(SUM(type = 'Complaint'), 0)      AS complaints,
                COALESCE(SUM(status = 'Pending'), 0)      AS pending,
                COALESCE(SUM(status = 'Under Review'), 0) AS under_review,
                COALESCE(SUM(status = 'Resolved'), 0)     AS resolved
         FROM feedback"
    )->fetch_assoc();

    sendJson(['success' => true, 'stats' => [
        'students'     => $students,
        'total'        => (int) $row['total'],
        'feedback'     => (int) $row['feedback'],
        'complaints'   => (int) $row['complaints'],
        'pending'      => (int) $row['pending'],
        'under_review' => (int) $row['under_review'],
        'resolved'     => (int) $row['resolved'],
    ]]);
}

// Student: only count their own records.
$stmt = $conn->prepare(
    "SELECT COUNT(*) AS total,
            COALESCE(SUM(status = 'Pending'), 0)      AS pending,
            COALESCE(SUM(status = 'Under Review'), 0) AS under_review,
            COALESCE(SUM(status = 'Resolved'), 0)     AS resolved
     FROM feedback WHERE user_id = ?"
);
$stmt->bind_param('i', $user['id']);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();
$stmt->close();

sendJson(['success' => true, 'stats' => [
    'total'        => (int) $row['total'],
    'pending'      => (int) $row['pending'],
    'under_review' => (int) $row['under_review'],
    'resolved'     => (int) $row['resolved'],
]]);
