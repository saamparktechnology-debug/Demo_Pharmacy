<?php
/**
 * SAAMPARK Pharmacy - Customer/Patient Login
 * SAAMPARK Pharmacy
 */
if (!defined('ROOT')) define('ROOT', dirname(dirname(dirname(__FILE__))));
require_once ROOT.'/config/app.php';
startSession();
if (!empty($_SESSION['cust_id'])) { header('Location: index.php?p=cust_dash'); exit; }

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrf(); $ctx = 'customer';
    $isDemo = post('demo_login') === '1';
    $email = post('email'); $pw = post('password');
    if ($isDemo) {
        $cust = $db->findOne('customers', fn($c) => ($c['active'] ?? true) && !empty($c['verified']));
        if (!$cust) {
            $cid = $db->insert('customers', ['name'=>'Demo Patient','phone'=>'+91 98000 00002','email'=>'demo.patient@saamparktechnology.com','password'=>password_hash('123456',PASSWORD_DEFAULT),'active'=>1,'verified'=>1,'created_at'=>date('Y-m-d H:i:s')]);
            $cust = $db->findOne('customers', fn($c) => $c['id'] === $cid);
        }
        clearAttempts($ctx);
        session_regenerate_id(true);
        $_SESSION['cust_id']       = $cust['id'];
        $_SESSION['customer_name'] = $cust['name'];
        $_SESSION['cust_verified'] = true;
        $db->update('customers', fn($c) => $c['id'] === $cust['id'], ['last_login' => date('Y-m-d H:i:s')]);
        setFlash('success', 'Welcome, ' . $cust['name'] . '!');
        header('Location: index.php?p=cust_dash'); exit;
    } elseif (isLockedOut($ctx)) {
        $error = 'Too many failed attempts. Please wait ' . LOCKOUT_MIN . ' minutes.';
    } elseif (!$email || !$pw) {
        $error = 'Please enter your email and password.';
    } else {
        $cust = $db->findOne('customers', fn($c) =>
            strtolower($c['email'] ?? '') === strtolower($email) &&
            ($c['active'] ?? true) &&
            !empty($c['password'])
        );
        if ($cust && password_verify($pw, $cust['password'])) {
            if (empty($cust['verified'])) {
                $error = 'Please verify your email before signing in.';
            } else {
                clearAttempts($ctx);
                session_regenerate_id(true);
                $_SESSION['cust_id']      = $cust['id'];
                $_SESSION['customer_name']= $cust['name'];
                $_SESSION['cust_verified']= true;
                $db->update('customers', fn($c) => $c['id'] === $cust['id'], ['last_login' => date('Y-m-d H:i:s')]);
                setFlash('success', 'Welcome, ' . $cust['name'] . '!');
                header('Location: index.php?p=cust_dash'); exit;
            }
        } else {
            recordAttempt($ctx);
            $error = 'Invalid email or password.';
        }
    }
}
$cfg = getSettings();
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Patient Login &mdash; <?=e($cfg['store_name']??APP_NAME)?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<link rel="icon" type="image/svg+xml" href="<?=assetUrl('assets/img/favicon.svg')?>">
<link rel="stylesheet" href="<?=assetUrl('assets/css/app.css')?>">
</head>
<body>
<div class="auth-page">
<div class="auth-shell">
  <?php include ROOT . '/views/auth_showcase.php'; ?>
  <div class="auth-card">
    <h2 class="auth-h2">Patient Portal</h2>
    <p class="auth-sub">Access your purchase history and orders at <?=e($cfg['store_name']??APP_NAME)?></p>

    <?php if ($error): ?>
    <div class="alert alert-danger"><span class="alert-body"><?=e($error)?></span></div>
    <?php endif; ?>

    <form method="POST" novalidate><?=csrfField()?>
      <div class="form-group">
        <label class="form-label">Email Address</label>
        <div class="auth-input-wrap">
          <span class="auth-input-ico"><svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>
          <input type="email" name="email" value="<?=e(post('email'))?>" placeholder="you@example.com" required autofocus>
        </div>
      </div>
      <div class="form-group" style="margin-bottom:20px">
        <label class="form-label">Password</label>
        <div class="auth-input-wrap">
          <span class="auth-input-ico"><svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
          <input type="password" id="cust_pwd" name="password" placeholder="Password" required>
          <button type="button" class="auth-eye-btn" aria-label="Toggle password" onclick="toggleAuthPwd('cust_pwd',this)">
            <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      </div>
      <button type="submit" class="btn btn-glass-primary btn-block btn-lg">Sign In</button>
      <button type="submit" name="demo_login" value="1" formnovalidate class="btn btn-block" style="margin-top:10px;background:rgba(45,212,191,.18);border:1px solid rgba(94,234,212,.45);color:#ccfbf1;font-weight:700;padding:11px 18px;border-radius:12px">
        Instant 1-Click Demo Login (Patient)
      </button>
    </form>

    <div class="auth-divider">Account &amp; Portals</div>
    <div class="portal-pills">
      <a href="index.php?p=cust_reg" class="portal-pill">Create Account</a>
      <a href="index.php?p=resend_verify" class="portal-pill">Verify Email</a>
      <a href="index.php?p=login" class="portal-pill">Admin Portal</a>
      <a href="index.php?p=sup_login" class="portal-pill">Supplier Portal</a>
    </div>
    <div class="auth-footer">&copy; <?= date('Y') ?> <?=e($cfg['store_name']??APP_NAME)?></div>
  </div>
</div>
</div>
<script src="<?=assetUrl('assets/js/app.js')?>"></script>
</body></html>
