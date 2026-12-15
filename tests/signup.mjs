import fs from 'fs';
import path from 'path';
import { cleanSignup } from '../functions/_lib/signup.js';
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };

const ok = cleanSignup({ email: '  Builder@Example.com ', page: '/plywood-sheet-calculator/?x=1' });
if (!ok.ok || ok.email !== 'builder@example.com' || ok.page !== '/plywood-sheet-calculator/') bad('clean', ok);
if (cleanSignup({ email: 'not-an-email' }).ok) bad('reject junk');
if (cleanSignup({ email: '' }).ok) bad('reject empty');
if (cleanSignup(null).ok) bad('reject null');
if (cleanSignup({ email: 'a@b.co', company: 'acme' }).ignored !== true) bad('honeypot');
if (cleanSignup({ email: 'a@b.co', company: '   ' }).ignored) bad('blank honeypot still signs up');
const weird = cleanSignup({ email: 'a@b.co', page: 'https://evil.example/phish' });
if (weird.page !== '/') bad('page must stay on this site', weird);
const long = cleanSignup({ email: 'a@b.co', page: '/' + 'x'.repeat(300) });
if (long.page !== '/') bad('long page');
if (cleanSignup({ email: 'a@b.co' }).page !== '/') bad('default page');

const fn = fs.readFileSync(path.join(import.meta.dirname, '../functions/api/subscribe.js'), 'utf8');
if (!fn.includes('.bind(') || fn.includes('VALUES (\'') || fn.includes('VALUES ("')) bad('query must be bound');
if (!fn.includes('SIGNUPS')) bad('binding');
if (!fn.includes('ON CONFLICT(email)')) bad('dedupe');

console.log(errs ? `signup: ${errs} errors` : 'signup: ok');
process.exitCode = errs ? 1 : 0;
