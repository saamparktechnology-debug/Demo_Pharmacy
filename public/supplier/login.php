<?php
if (!defined('ROOT')) define('ROOT', dirname(dirname(dirname(__FILE__))));
require_once ROOT.'/config/app.php'; startSession();
if(!empty($_SESSION['supplier_id'])){header('Location: index.php?p=sup_dash');exit;}
$error='';
if($_SERVER['REQUEST_METHOD']==='POST'){
    verifyCsrf(); $ctx='supplier';
    $isDemo=post('demo_login')==='1';
    $uname=post('username'); $pw=post('password');
    if($isDemo){
        $su=$db->findOne('supplier_users',fn($u)=>($u['active']??true));
        if(!$su){
            $sup=$db->findOne('suppliers',fn($s)=>true);
            $supId=$sup['id']??$db->insert('suppliers',['name'=>'Demo Pharma Distributors','contact'=>'Demo Supplier','phone'=>'+91 98000 00001','email'=>'supplier@demo.local','created_at'=>date('Y-m-d H:i:s')]);
            $suId=$db->insert('supplier_users',['supplier_id'=>$supId,'name'=>'Demo Supplier','username'=>'demo_supplier','email'=>'supplier@demo.local','password'=>password_hash('123456',PASSWORD_DEFAULT),'active'=>1,'verified'=>1,'created_at'=>date('Y-m-d H:i:s')]);
            $su=$db->findOne('supplier_users',fn($u)=>$u['id']===$suId);
        }
        clearAttempts($ctx); session_regenerate_id(true);
        $_SESSION['supplier_id']=$su['id']; $_SESSION['supplier_name']=$su['username'];
        $sup=$db->findOne('suppliers',fn($s)=>$s['id']===$su['supplier_id']);
        $_SESSION['supplier_company']=$sup['name']??'Supplier';
        $db->update('supplier_users',fn($u)=>$u['id']===$su['id'],['last_login'=>date('Y-m-d H:i:s')]);
        setFlash('success','Welcome, '.($su['username']).'!'); header('Location: index.php?p=sup_dash');exit;
    } elseif(isLockedOut($ctx)){$error='Too many attempts. Wait '.LOCKOUT_MIN.' min.';}
    elseif(!$uname||!$pw){$error='Enter credentials.';}
    else{
        $su=$db->findOne('supplier_users',fn($u)=>strtolower($u['username']??'')===strtolower($uname)&&($u['active']??true));
        if($su&&password_verify($pw,$su['password']??'')){
            clearAttempts($ctx); session_regenerate_id(true);
            $_SESSION['supplier_id']=$su['id']; $_SESSION['supplier_name']=$su['username'];
            $sup=$db->findOne('suppliers',fn($s)=>$s['id']===$su['supplier_id']);
            $_SESSION['supplier_company']=$sup['name']??'Supplier';
            $db->update('supplier_users',fn($u)=>$u['id']===$su['id'],['last_login'=>date('Y-m-d H:i:s')]);
            setFlash('success','Welcome, '.($su['username']).'!'); header('Location: index.php?p=sup_dash');exit;
        } else { recordAttempt($ctx); $error='Invalid credentials.'; }
    }
}
$cfg=getSettings();
?>
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Supplier Login — <?=e($cfg['store_name']??APP_NAME)?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<link rel="icon" type="image/svg+xml" href="<?= assetUrl('assets/img/favicon.svg') ?>">
<link rel="stylesheet" href="<?= assetUrl('assets/css/app.css') ?>"></head><body>
<div class="auth-page">
<div class="auth-shell">
  <?php include ROOT . '/views/auth_showcase.php'; ?>
  <div class="auth-card">
    <h2 class="auth-h2">Supplier Portal</h2>
    <p class="auth-sub">Sign in to <?=e($cfg['store_name']??APP_NAME)?> Supplier Desk</p>
    <?php if($error):?><div class="alert alert-danger"><span class="alert-body"><?=e($error)?></span></div><?php endif;?>
    <form method="POST" novalidate><?=csrfField()?>
      <div class="form-group">
        <label class="form-label">Username</label>
        <div class="auth-input-wrap">
          <span class="auth-input-ico"><svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
          <input type="text" name="username" value="<?=e(post('username'))?>" placeholder="Supplier username" required autofocus autocomplete="username">
        </div>
      </div>
      <div class="form-group" style="margin-bottom:20px">
        <label class="form-label">Password</label>
        <div class="auth-input-wrap">
          <span class="auth-input-ico"><svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
          <input type="password" id="sup_pwd" name="password" placeholder="Password" required>
          <button type="button" class="auth-eye-btn" aria-label="Toggle password" onclick="toggleAuthPwd('sup_pwd',this)">
            <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      </div>
      <button type="submit" class="btn btn-glass-primary btn-block btn-lg">Sign In</button>
      <button type="submit" name="demo_login" value="1" formnovalidate class="btn btn-block" style="margin-top:10px;background:rgba(45,212,191,.18);border:1px solid rgba(94,234,212,.45);color:#ccfbf1;font-weight:700;padding:11px 18px;border-radius:12px">
        Instant 1-Click Demo Login (Supplier)
      </button>
    </form>
    <div class="auth-divider">Other Portals</div>
    <div class="portal-pills">
      <a href="index.php?p=login" class="portal-pill">Admin Portal</a>
      <a href="index.php?p=cust_login" class="portal-pill">Patient Portal</a>
    </div>
    <div class="auth-footer">&copy; <?= date('Y') ?> <?=e($cfg['store_name']??APP_NAME)?></div>
  </div>
</div>
</div>
<script src="<?= assetUrl('assets/js/app.js') ?>"></script></body></html>
