#!/usr/bin/env node
/**
 * Audit anti-fuite pour le dépôt PUBLIC Kiwi-ma/Kiwi-ma.
 * Garantit qu'aucun projet perso/cœur, mention interne ou secret n'apparaît jamais publiquement.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEXT_EXT = new Set(['.md', '.svg', '.txt', '.html', '.json', '.yml', '.yaml', '.mjs', '.js']);
const SKIP_DIRS = new Set(['.git', 'node_modules']);

const FORBIDDEN = [
  { name: 'Mode Dieu', re: /mode\s+dieu/i },
  { name: 'lerestedelamour', re: /lerestedelamour|reste[\s-]*de[\s-]*l['’]?amour/i },
  { name: 'Coraline', re: /coraline/i },
  { name: 'Omega-Dex', re: /\bom[eé]ga[\s-]*dex/i },
  { name: 'Pokémon', re: /pok[eé]mon/i },
  { name: 'ARE (chômage)', re: /\bARE\b/ },
  { name: 'Auchan', re: /auchan/i },
  { name: 'SODEXO', re: /sodexo/i },
  { name: 'MARINE (interne)', re: /\bMARINE\b|marine\s+nationale/ },
  { name: 'Suno', re: /\bsuno\b/i },
  { name: 'Bunker', re: /\bbunker\b/i },
  { name: 'BrikiForge', re: /brikiforge|cubiforge/i },
  { name: 'Brand Codex privé', re: /brand-codex/i },
  { name: 'Clé privée PEM', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Clé Stripe', re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/ },
  { name: 'Clé Google API', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'Token GitHub', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/ },
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP_DIRS.has(name)) return [];
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const problems = [];
let scanned = 0;
for (const file of walk(ROOT)) {
  const rel = relative(ROOT, file);
  if (rel === 'scripts/audit-public-clean.mjs') continue;
  if (!TEXT_EXT.has(extname(file).toLowerCase())) continue;
  scanned++;
  const txt = readFileSync(file, 'utf8');
  for (const rule of FORBIDDEN) {
    if (rule.re.test(txt)) problems.push(`${rel} → ${rule.name}`);
  }
}

if (problems.length) {
  console.error(`❌ Fuite détectée sur le dépôt public :\n` + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
console.log(`✅ Audit profil public Kiwi-ma : ${scanned} fichiers vérifiés, 0 fuite, 0 secret.`);
