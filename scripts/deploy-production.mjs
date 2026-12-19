import { execFileSync } from 'node:child_process';

const branch = execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim();
if (branch !== 'main') {
  console.error('Production deployment is only allowed from main after an accepted merge.');
  process.exit(1);
}

execFileSync('npx', ['wrangler', 'deploy'], { stdio: 'inherit' });
