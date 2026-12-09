// Firebase's safety rules as this app has them (firestore.rules). The copy on the website and on
// GitHub keeps two placeholders; the app fills in the two login emails, so no email is published.
import RULES from '../../firestore.rules?raw';

export { RULES };

export function rulesText(shared, me) {
  return RULES.replace(/replace-with-cashbook-email/g, (shared || 'replace-with-cashbook-email').toLowerCase()).replace(/replace-with-your-email/g, (me || 'replace-with-your-email').toLowerCase());
}

// The two emails that go into the rules: yours (the master's, when signed in as the master) and the
// shared cashbook login's. logins: { me, shared } kept on the jacquard book.
export function rulesEmails(ctx, logins) {
  const email = ctx.user && ctx.user.email ? ctx.user.email.toLowerCase() : '';
  const me = (ctx.access && ctx.access.master && email) || (logins && logins.me) || '';
  const shared = (logins && logins.shared) || (email && email !== me ? email : '');
  return { me, shared };
}
