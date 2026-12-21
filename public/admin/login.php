<?php
/**
 * SAAMPARK Pharmacy - Admin Login
 * SAAMPARK Pharmacy
 */
if (!defined('ROOT'))
  define('ROOT', dirname(dirname(dirname(__FILE__))));
require_once ROOT . '/config/app.php';
startSession();
if (!empty($_SESSION['admin_id'])) {
  header('Location: index.php?p=dashboard');
  exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  verifyCsrf();
  $ctx = 'admin';
  $login = post('login');
  $pw = post('password');

  if (isLockedOut($ctx)) {
    $error = 'Too many failed attempts. Please wait ' . LOCKOUT_MIN . ' minutes.';
  } elseif (!$login || !$pw) {
    $error = 'Please enter your credentials.';
  } else {
    $user = $db->findOne(
      'users',
      fn($u) =>
        in_array($u['role'] ?? '', ['admin', 'staff']) &&
        (strtolower($u['email'] ?? '') === strtolower($login) || strtolower($u['username'] ?? '') === strtolower($login)) &&
        ($u['active'] ?? true)
    );
    if ($user && password_verify($pw, $user['password'])) {
      clearAttempts($ctx);
      session_regenerate_id(true);
      $_SESSION['admin_id'] = $user['id'];
      $_SESSION['admin_name'] = $user['name'];
      $_SESSION['admin_role'] = $user['role'];
      $db->update('users', fn($u) => $u['id'] === $user['id'], ['last_login' => date('Y-m-d H:i:s')]);
      setFlash('success', 'Welcome, ' . $user['name'] . '!');
      header('Location: index.php?p=dashboard');
      exit;
    } else {
      recordAttempt($ctx);
      $error = 'Incorrect username/email or password.';
    }
  }
}
$cfg = getSettings();
?>
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Sign In &mdash; <?= e($cfg['store_name'] ?? APP_NAME) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
  <link rel="icon" type="image/svg+xml" href="<?php echo assetUrl('assets/img/favicon.svg'); ?>">
<link rel="stylesheet" href="<?php echo assetUrl('assets/css/app.css'); ?>">
</head>

<body>
<div class="auth-page">
<div class="auth-shell">
  <?php include ROOT . '/views/auth_showcase.php'; ?>
  <div class="auth-card">
    <h2 class="auth-h2">Welcome Back</h2>
    <p class="auth-sub">Sign in to <?= e($cfg['store_name'] ?? APP_NAME) ?> Admin &amp; Staff</p>

    <?php if ($error): ?>
    <div class="alert alert-danger"><span class="alert-body"><?= e($error) ?></span></div>
    <?php endif; ?>

    <form method="POST" novalidate>
      <?= csrfField() ?>
      <div class="form-group">
        <label class="form-label">Username or Email</label>
        <div class="auth-input-wrap">
          <span class="auth-input-ico"><svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
          <input type="text" name="login" value="<?= e(post('login')) ?>" placeholder="Username or Email" required autofocus autocomplete="username">
        </div>
      </div>
      <div class="form-group" style="margin-bottom:20px">
        <label class="form-label">Password</label>
        <div class="auth-input-wrap">
          <span class="auth-input-ico"><svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
          <input type="password" id="admin_pwd" name="password" placeholder="Password" required autocomplete="current-password">
          <button type="button" class="auth-eye-btn" aria-label="Toggle password" onclick="toggleAuthPwd('admin_pwd',this)">
            <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      </div>
      <button type="submit" class="btn btn-glass-primary btn-block btn-lg">Sign In</button>
    </form>

    <div class="auth-divider">Other Portals</div>
    <div class="portal-pills">
      <a href="index.php?p=sup_login" class="portal-pill">Supplier Portal</a>
      <a href="index.php?p=cust_login" class="portal-pill">Patient Portal</a>
    </div>
    <div class="auth-footer">&copy; <?= date('Y') ?> <?= e($cfg['store_name'] ?? APP_NAME) ?></div>
  </div>
  <script src="<?php echo assetUrl('assets/js/app.js'); ?>"></script>
</body>

</html>