<?php
/**
 * Shared Liquid-Glass Left Showcase Panel for Auth Pages
 */
$storeTitle = e($cfg['store_name'] ?? APP_NAME);
?>
<div class="glass-panel">
  <div class="auth-logo">
    <div class="auth-logo-icon">
      <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
    </div>
    <div class="auth-logo-text">
      <div class="glass-badge">Pharmacy ERP &bull; India</div>
      <h1><?= $storeTitle ?></h1>
    </div>
  </div>
  <p class="glass-lead">
    Complete pharmacy billing, batch &amp; expiry control, GST invoicing, and supplier-patient coordination &mdash; built for speed, accuracy, and daily counter operations.
  </p>
  <div class="glass-feats">
    <div class="glass-feat">
      <div class="glass-feat-ico" style="background:linear-gradient(135deg,#0d9488,#0f766e)">
        <svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="10" x2="18" y2="10"/><line x1="6" y1="14" x2="12" y2="14"/></svg>
      </div>
      <div>
        <div class="glass-feat-title">Smart POS &amp; GST Billing (&#8377;)</div>
        <div class="glass-feat-sub">Instant strip/unit billing, HSN &amp; GST-inclusive MRP invoices</div>
      </div>
    </div>
    <div class="glass-feat">
      <div class="glass-feat-ico" style="background:linear-gradient(135deg,#ea580c,#c2410c)">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      </div>
      <div>
        <div class="glass-feat-title">Batch, Expiry &amp; Rack Alerts</div>
        <div class="glass-feat-sub">Automated low-stock, 30/90-day expiry &amp; rack tracking</div>
      </div>
    </div>
    <div class="glass-feat">
      <div class="glass-feat-ico" style="background:linear-gradient(135deg,#2563eb,#1d4ed8)">
        <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
      </div>
      <div>
        <div class="glass-feat-title">Supplier &amp; Patient Portals</div>
        <div class="glass-feat-sub">Purchase orders, digital receipts, returns &amp; ledger sync</div>
      </div>
    </div>
  </div>
</div>
<script>
function toggleAuthPwd(id, btn){
  var el = document.getElementById(id);
  if(!el) return;
  el.type = el.type === 'password' ? 'text' : 'password';
  btn.setAttribute('aria-pressed', el.type === 'text' ? 'true' : 'false');
}
</script>
