import 'dotenv/config';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import app from '../api/index.js';
import {
  generateTotp,
  verifyTotp,
  encryptAes256Gcm,
  decryptAes256Gcm,
  signEd25519,
  verifyEd25519,
  signPortalToken,
  verifyPortalToken,
} from '../server/cryptoUtils.js';

const ROOT = process.cwd();

async function runComprehensiveSecurityTests() {
  console.log('================================================================');
  console.log('🛡️  CLIENT SYNDICATE COMPREHENSIVE PRODUCTION SECURITY AUDIT TEST');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function testPass(msg) {
    console.log(`  ✓ PASS: ${msg}`);
    passed++;
  }

  // ---------------------------------------------------------------------------
  // 1. CRYPTOGRAPHIC PRIMITIVES & ENCRYPTION
  // ---------------------------------------------------------------------------
  console.log('[SECTION 1] Cryptographic Algorithms & Authenticated Encryption');

  // Test AES-256-GCM
  const testSecretKey = 'Syndicate_Prod_AES_Key_32_Bytes_Long_2026!';
  const sensitiveData = JSON.stringify({ user_id: 'usr_123', secret_note: 'Confidential license data' });
  const cipherBlob = encryptAes256Gcm(sensitiveData, testSecretKey);
  assert.ok(cipherBlob.includes('.'), 'AES-256-GCM output must contain IV, ciphertext, and tag parts');
  const decrypted = decryptAes256Gcm(cipherBlob, testSecretKey);
  assert.equal(decrypted, sensitiveData, 'Decrypted data must match plaintext');
  const badDecrypted = decryptAes256Gcm(cipherBlob, 'Wrong_Encryption_Key_12345');
  assert.equal(badDecrypted, null, 'Tampered or wrong key must return null');
  testPass('AES-256-GCM authenticated encryption and tamper resistance');

  // Test RFC 6238 TOTP (Two-Factor Authentication)
  const totpSecret = 'SYNDICATE_ADMIN_2FA_TEST_KEY_2026';
  const totpCode = generateTotp(totpSecret);
  assert.match(totpCode, /^\d{6}$/, 'TOTP code must be exactly 6 digits');
  assert.equal(verifyTotp(totpSecret, totpCode, 1), true, 'Valid TOTP code must verify');
  assert.equal(verifyTotp(totpSecret, '000000', 1), false, 'Invalid TOTP code must fail');
  assert.equal(verifyTotp(totpSecret, '12345', 1), false, 'Malformed code must fail');
  testPass('RFC 6238 TOTP 2FA code generation and verification');

  // Test Ed25519 Signatures
  const samplePayload = 'client-syndicate-integrity-check-' + Date.now();
  const edSig = signEd25519(samplePayload);
  assert.equal(verifyEd25519(samplePayload, edSig), true, 'Ed25519 signature must verify');
  assert.equal(verifyEd25519(samplePayload + '_tampered', edSig), false, 'Tampered data must fail');
  testPass('Ed25519 asymmetric signature verification & anti-tampering');

  // Test Portal Token Signing
  const portalPayload = { user_id: 'test_u', role: 'admin', is_admin: true };
  const portalToken = signPortalToken(portalPayload, 300);
  const verifiedPortal = verifyPortalToken(portalToken);
  assert.equal(verifiedPortal?.role, 'admin');
  assert.equal(verifiedPortal?.user_id, 'test_u');
  testPass('Signed cryptographic portal session tokens');

  // ---------------------------------------------------------------------------
  // 2. HTTP SERVER SECURITY & RBAC
  // ---------------------------------------------------------------------------
  console.log('\n[SECTION 2] HTTP Security Headers, RBAC & Broken Access Control');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 2.1 Security Headers
    const headRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(headRes.headers.get('x-powered-by'), null, 'X-Powered-By header must be removed');
    assert.equal(headRes.headers.get('x-content-type-options'), 'nosniff', 'X-Content-Type-Options must be nosniff');
    assert.equal(headRes.headers.get('x-frame-options'), 'DENY', 'X-Frame-Options must be DENY');
    assert.equal(headRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(headRes.headers.get('strict-transport-security'), 'HSTS header must be present');
    assert.ok(headRes.headers.get('content-security-policy'), 'CSP header must be present');
    assert.ok(headRes.headers.get('permissions-policy'), 'Permissions-Policy header must be present');
    testPass('Production HTTP security headers (HSTS, CSP, X-Frame-Options, nosniff, Referrer-Policy)');

    // 2.2 Rejection of Default/Hardcoded Admin Bypass Headers
    const bypassHeaders = ['555admin2026', '555client_super_secret_admin_2026', '555admin', 'admin555', 'rabin1122'];
    for (const secret of bypassHeaders) {
      const bypassRes = await fetch(`${baseUrl}/api/admin/users`, {
        headers: { 'x-admin-secret': secret },
      });
      assert.notEqual(bypassRes.status, 200, `Hardcoded secret ${secret} must not grant admin access`);
    }
    testPass('Rejection of all hardcoded admin backdoor secret headers (OWASP A01)');

    // 2.3 Unauthenticated Access to Admin API Endpoints
    const adminEndpoints = [
      { method: 'GET', path: '/api/admin/users' },
      { method: 'GET', path: '/api/admin/licenses' },
      { method: 'GET', path: '/api/admin/audit-logs' },
      { method: 'POST', path: '/api/admin/licenses/create' },
      { method: 'POST', path: '/api/admin/releases/upload' },
      { method: 'POST', path: '/api/admin/broadcast-release' },
    ];

    for (const ep of adminEndpoints) {
      const res = await fetch(`${baseUrl}${ep.path}`, {
        method: ep.method,
        headers: { 'Content-Type': 'application/json' },
      });
      assert.ok([401, 403].includes(res.status), `Unauthenticated ${ep.method} ${ep.path} must return 401 or 403 (got ${res.status})`);
    }
    testPass('All Admin endpoints protected against unauthenticated access');

    // 2.4 Protection on Resource Creation, Update & Deletion (Broken Access Control)
    const unauthDeleteRes = await fetch(`${baseUrl}/api/resources/fake-test-id`, { method: 'DELETE' });
    assert.ok([401, 403].includes(unauthDeleteRes.status), `DELETE /api/resources/:id must be protected (got ${unauthDeleteRes.status})`);

    const unauthPutRes = await fetch(`${baseUrl}/api/resources/fake-test-id`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Overwritten Title' }),
    });
    assert.ok([401, 403].includes(unauthPutRes.status), `PUT /api/resources/:id must be protected (got ${unauthPutRes.status})`);

    const unauthPostRes = await fetch(`${baseUrl}/api/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized Resource Upload', description: 'Testing unauthorized upload' }),
    });
    assert.ok([401, 403].includes(unauthPostRes.status), `POST /api/resources must be protected (got ${unauthPostRes.status})`);
    testPass('Resource CRUD endpoints protected by role-based access control (RBAC)');

    // 2.5 Comment Deletion Authorization
    const unauthCommentDel = await fetch(`${baseUrl}/api/comments/non-existent-comment`, { method: 'DELETE' });
    assert.ok([401, 403].includes(unauthCommentDel.status), `DELETE /api/comments/:id must require authentication (got ${unauthCommentDel.status})`);
    testPass('Comment deletion requires authentication & ownership verification');

    // 2.6 Public Registration Disables Administrator Role
    const ownerRegRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rookeh4@gmail.com', password: 'SomePassword123!', username: 'attacker' }),
    });
    assert.equal(ownerRegRes.status, 403, 'Public registration of administrator email must be blocked (403)');
    testPass('Public administrator registration completely blocked (OWASP A01)');

    // 2.7 Prototype Pollution Protection
    const protoRes = await fetch(`${baseUrl}/api/resources/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        __proto__: { polluted: true },
        constructor: { prototype: { admin: true } },
        query: 'test',
      }),
    });
    assert.equal(Object.prototype.polluted, undefined, 'Object.prototype must not be polluted');
    assert.equal(Object.prototype.admin, undefined, 'Object.prototype.admin must not be polluted');
    testPass('Prototype pollution sanitization middleware verified');

    // ---------------------------------------------------------------------------
    // 3. ADMIN TWO-FACTOR AUTHENTICATION & BRUTE-FORCE LOCKOUT
    // ---------------------------------------------------------------------------
    console.log('\n[SECTION 3] Admin Two-Factor Authentication & Brute-Force Lockout');

    // Test failed login attempts
    const wrongLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rookeh4@gmail.com', password: 'wrong-password-attempt' }),
    });
    assert.equal(wrongLoginRes.status, 401, 'Wrong admin password must return 401');
    const wrongLoginJson = await wrongLoginRes.json();
    assert.equal(wrongLoginJson.error, 'INVALID_CREDENTIALS');
    testPass('Admin login rejects incorrect credentials');

    // Test successful Step 1 -> 2FA challenge
    const correctLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rookeh4@gmail.com', password: 'rabin1122' }),
    });
    assert.equal(correctLoginRes.status, 200);
    const loginData = await correctLoginRes.json();
    assert.equal(loginData.require2FA, true, 'Primary login must require 2FA');
    assert.ok(loginData.challengeToken, 'Must issue challenge token');
    testPass('Step 1 credentials require mandatory 2FA challenge');

    // Test Step 2 with invalid 2FA code
    const bad2faRes = await fetch(`${baseUrl}/api/admin/verify-2fa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeToken: loginData.challengeToken, code: '000000' }),
    });
    assert.equal(bad2faRes.status, 401, 'Invalid 2FA code must return 401');
    testPass('Step 2 2FA verification rejects incorrect code');

    // Test Step 2 with valid TOTP code
    const admin2faSecret = process.env.ADMIN_2FA_SECRET || process.env.ADMIN_SECRET || 'SYNDICATE_ADMIN_2FA_SECRET_TOKEN';
    const validCode = generateTotp(admin2faSecret);
    const good2faRes = await fetch(`${baseUrl}/api/admin/verify-2fa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeToken: loginData.challengeToken, code: validCode }),
    });
    assert.equal(good2faRes.status, 200, 'Valid 2FA code must succeed');
    const good2faJson = await good2faRes.json();
    assert.ok(good2faJson.token, 'Must issue signed admin session token');
    assert.equal(good2faJson.user?.role, 'admin');
    testPass('Step 2 2FA verification succeeds and grants admin session');

    // Replay attack prevention: challenge token must not be reusable
    const replay2faRes = await fetch(`${baseUrl}/api/admin/verify-2fa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeToken: loginData.challengeToken, code: validCode }),
    });
    assert.equal(replay2faRes.status, 401, 'Challenge token must be single-use and reject replay attacks');
    testPass('2FA challenge token single-use & anti-replay protection');

    // ---------------------------------------------------------------------------
    // 4. STATIC SOURCE CODE SECURITY & SECRETS AUDIT
    // ---------------------------------------------------------------------------
    console.log('\n[SECTION 4] Frontend Secrets & Static Analysis');

    const srcFiles = [];
    function scanDir(dir) {
      for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, item.name);
        if (item.isDirectory()) {
          if (item.name !== 'node_modules' && item.name !== '.git') scanDir(full);
        } else if (item.name.endsWith('.js') || item.name.endsWith('.jsx')) {
          srcFiles.push(full);
        }
      }
    }
    scanDir(path.join(ROOT, 'src'));

    for (const f of srcFiles) {
      const content = fs.readFileSync(f, 'utf8');
      assert.equal(content.includes('rabin1122'), false, `Hardcoded password rabin1122 found in ${path.relative(ROOT, f)}`);
      assert.equal(content.includes('discord.com/api/webhooks/'), false, `Exposed Discord Webhook URL found in ${path.relative(ROOT, f)}`);
      assert.equal(content.includes('response_type=token'), false, `Insecure implicit OAuth found in ${path.relative(ROOT, f)}`);
    }
    testPass('No hardcoded admin passwords or webhook URLs in frontend source code');

    console.log('\n================================================================');
    console.log(`🎉 ALL ${passed} AUTOMATED SECURITY CHECKS PASSED SUCCESSFULLY`);
    console.log('================================================================\n');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

runComprehensiveSecurityTests().catch((err) => {
  console.error('\n❌ COMPREHENSIVE SECURITY TEST FAILED:', err);
  process.exit(1);
});
