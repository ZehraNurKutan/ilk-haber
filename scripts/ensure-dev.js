/**
 * npm run dev öncesi: kök ve backend paketleri ile .env yoksa oluşturur.
 * GitHub zip'inde node_modules yoktur; concurrently ve serve kökte kurulur.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const backend = path.join(root, 'backend');
const modules = path.join(backend, 'node_modules', 'express');
const envFile = path.join(backend, '.env');
const example = path.join(backend, '.env.example');
const concurrently = path.join(root, 'node_modules', 'concurrently');
const serve = path.join(root, 'node_modules', 'serve');

if (!fs.existsSync(concurrently) || !fs.existsSync(serve)) {
  console.log('[dev] site paketleri kuruluyor (concurrently, serve). İlk seferde bir dakika sürebilir...');
  const installRoot = spawnSync('npm install', {
    cwd: root,
    stdio: 'inherit',
    shell: true
  });
  if (installRoot.status !== 0) {
    process.exit(installRoot.status || 1);
  }
}

if (!fs.existsSync(modules)) {
  console.log('[dev] backend bağımlılıkları kuruluyor (ilk seferde birkaç dakika sürebilir)...');
  const install = spawnSync('npm install --prefix backend', {
    cwd: root,
    stdio: 'inherit',
    shell: true
  });
  if (install.status !== 0) {
    process.exit(install.status || 1);
  }
}

if (!fs.existsSync(envFile)) {
  if (!fs.existsSync(example)) {
    console.error('[dev] backend/.env.example bulunamadı');
    process.exit(1);
  }
  fs.copyFileSync(example, envFile);
  console.log('[dev] backend/.env oluşturuldu (.env.example kopyası).');
  console.log('[dev] AI Özet için backend/.env içindeki GROQ_API_KEY değerini kendi anahtarınla değiştir.');
}
