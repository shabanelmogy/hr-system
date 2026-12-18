import {
  maxLength,
  metadata,
  REQUIRED,
  validate,
  type SchemaPathTree,
} from '@angular/forms/signals';
import type { EmailDraft } from '../types/email-template';

export function validateEmailDraft(path: SchemaPathTree<EmailDraft>): void {
  metadata(path.subject, REQUIRED, () => true);
  metadata(path.body, REQUIRED, () => true);
  maxLength(path.subject, 200);
  validate(path.subject, ({ value }) =>
    !value().trim() || value().trim().length > 200 || /\p{Cc}/u.test(value())
      ? { kind: 'subject' }
      : undefined,
  );
  validate(path.body, ({ value }) => {
    const html = value();
    if (!html.trim() || html.length > 50000) return { kind: 'body' };
    return html.split('{ACTION_URL}').length === 2 ? undefined : { kind: 'action' };
  });
}
