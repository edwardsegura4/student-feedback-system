<?php
/**
 * logout.php - Destroys the session and sends the user back to the login page.
 */
session_start();

$_SESSION = [];                       // remove all session data

if (ini_get('session.use_cookies')) { // delete the session cookie too
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}

session_destroy();

header('Location: ../index.html?logged_out=1#login');
exit;
