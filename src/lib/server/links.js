import { createHmac } from "node:crypto";

const ALPHABET = "abcdefghijklmnopqrstuvwxyz234567"; // base32, lowercase

function base32(buf) {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
}

export function normalizeClient(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

// Each client's link code is derived from the client name and a secret key.
// The same name and key always give the same code, so links stay stable
// between builds, and without the key nobody can work out a code.
// 20 base32 characters = 100 bits, far too many to guess.
//
// version: raise it for one client (via CLIENT_LINK_VERSIONS) to give only that
// client a new link and retire the old one. Version 1 keeps the original link.
export function linkCode(clientName, secret, version = 1) {
  const suffix = version > 1 ? `:v${version}` : "";
  const mac = createHmac("sha256", secret).update("client:" + normalizeClient(clientName) + suffix).digest();
  return base32(mac).slice(0, 20);
}
