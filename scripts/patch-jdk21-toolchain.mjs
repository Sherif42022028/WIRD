import fs from 'node:fs';
import path from 'node:path';

const nm = path.resolve(process.cwd(), 'node_modules');
const patched = [];

function scan(dir, depth) {
  if (depth > 4 || !fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (depth === 0 && !/^(@react-native|react-native|expo)/.test(e.name)) continue;
      scan(p, depth + 1);
    } else if (/\.gradle(\.kts)?$/.test(e.name)) {
      const content = fs.readFileSync(p, 'utf8');
      if (/jvmToolchain\s*\(\s*17\s*\)/.test(content)) {
        const updated = content.replace(/jvmToolchain\s*\(\s*17\s*\)/g, 'jvmToolchain(21)');
        fs.writeFileSync(p, updated, 'utf8');
        patched.push(path.relative(process.cwd(), p));
      }
    }
  }
}

const jdkUtilPath = path.join(
  nm,
  '@react-native',
  'gradle-plugin',
  'react-native-gradle-plugin',
  'src',
  'main',
  'kotlin',
  'com',
  'facebook',
  'react',
  'utils',
  'JdkConfiguratorUtils.kt',
);
if (fs.existsSync(jdkUtilPath)) {
  const src = fs.readFileSync(jdkUtilPath, 'utf8');
  const next = src
    .replace(/JavaVersion\.VERSION_17/g, 'JavaVersion.VERSION_21')
    .replace(/jvmToolchain\s*\(\s*17\s*\)/g, 'jvmToolchain(21)');
  if (next !== src) {
    fs.writeFileSync(jdkUtilPath, next, 'utf8');
    patched.push(path.relative(process.cwd(), jdkUtilPath));
  }
}

scan(nm, 0);
console.log(`Patched ${patched.length} Gradle files for JDK 21:\n${patched.join('\n')}`);
