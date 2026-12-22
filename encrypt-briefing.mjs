#!/usr/bin/env node
// Encrypts a plain briefing JSON for the MZ Terminal web page (public-key flow v2).
// Usage: node encrypt-briefing.mjs <plain.json> <public-key.txt> <briefing.enc.json>
//
// No password is involved anywhere in this path. Mustafa generated an
// RSA-OAEP keypair in his browser, keeps the private key encrypted with his
// password on his own device, and shared only the PUBLIC key. This helper
// generates a random AES-256-GCM data key, encrypts the briefing with it,
// and wraps the data key with the RSA-OAEP public key. Only Mustafa's
// browser (password -> private key) can unwrap and read it.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const [inPath, pubPath, outPath] = process.argv.slice(2);
if (!inPath || !pubPath || !outPath) {
  console.error('usage: encrypt-briefing.mjs <plain.json> <public-key.txt> <briefing.enc.json>');
  process.exit(2);
}

// Public key file: either raw base64 SPKI, or the page's copy format
// "MZ-TERMINAL-PUBLIC-KEY-v2:<base64>". Public key only — never a secret.
const pubText = readFileSync(pubPath, 'utf8').trim();
const pubB64 = pubText.replace(/^MZ-TERMINAL-PUBLIC-KEY-v2:/, '').replace(/\s+/g, '');
if (!/^[A-Za-z0-9+/=]+$/.test(pubB64) || pubB64.length < 100) {
  console.error('public key file does not contain a valid MZ Terminal public key — refusing to publish plain briefing');
  process.exit(3);
}
let publicKey;
try {
  publicKey = await crypto.subtle.importKey(
    'spki', Buffer.from(pubB64, 'base64'),
    { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['wrapKey']);
} catch (e) {
  console.error('public key import failed — refusing to publish plain briefing:', e.message);
  process.exit(3);
}

const plain = readFileSync(inPath, 'utf8');
JSON.parse(plain); // validate JSON before encrypting

const dataKey = await crypto.subtle.generateKey(
  { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
const iv = crypto.getRandomValues(new Uint8Array(12));
const ct = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv }, dataKey, new TextEncoder().encode(plain));
const wrapped = await crypto.subtle.wrapKey(
  'raw', dataKey, publicKey, { name: 'RSA-OAEP' });

const b64 = buf => Buffer.from(buf).toString('base64');
writeFileSync(outPath, JSON.stringify({
  v: 2, alg: 'RSA-OAEP-256+AES-256-GCM',
  wrappedKey: b64(new Uint8Array(wrapped)),
  iv: b64(iv),
  ciphertext: b64(new Uint8Array(ct))
}));
console.log('encrypted briefing (public-key v2) written to', outPath);
