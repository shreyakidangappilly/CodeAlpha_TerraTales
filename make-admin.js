// Usage: node make-admin.js your-email@example.com
// Run this on your own computer. The website itself can never do this.
const db = require('./db');

const email = (process.argv[2] || '').trim().toLowerCase();

if (!email) {
  console.log('Usage: node make-admin.js your-email@example.com');
  process.exit(1);
}

const result = db.prepare('UPDATE users SET is_admin = 1 WHERE email = ?').run(email);

console.log(
  result.changes
    ? `${email} is now an admin.`
    : 'No user found with that email. Register on the website first, then run this again.'
);