import { readFileSync } from 'node:fs';
const audit = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (audit.error || !audit.metadata?.vulnerabilities) {
  console.error('No se pudo verificar la auditoría.');
  process.exit(1);
}
const counts = audit.metadata.vulnerabilities;
console.log('Auditoría npm:', counts);
if (counts.high || counts.critical) process.exit(1);
