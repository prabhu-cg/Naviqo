import { useState, type FormEvent } from 'react';
import { contactEmail } from '../content/site';

type Values = { name: string; email: string; subject: string; message: string };
const EMPTY: Values = { name: '', email: '', subject: '', message: '' };
const LIMITS: Values = { name: '100', email: '200', subject: '150', message: '4000' };

export function validate(v: Values): Partial<Values> {
  const errors: Partial<Values> = {};
  if (!v.name.trim()) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = 'Enter an email address such as name@example.com.';
  if (!v.subject.trim()) errors.subject = 'Enter a subject.';
  if (v.message.trim().length < 10) errors.message = 'Write at least 10 characters.';
  return errors;
}

/** The address and body of the email the form opens in the visitor's own mail app. */
export function mailtoLink(v: Values, to: string = contactEmail()): string {
  const body = `${v.message.trim()}\n\n${v.name.trim()}\n${v.email.trim()}`;
  return `mailto:${to}?subject=${encodeURIComponent(v.subject.trim())}&body=${encodeURIComponent(body)}`;
}

/**
 * Checks the fields, then opens the visitor's email app with the message ready
 * to send. Nothing leaves the browser until they send the email themselves.
 */
export function ContactForm({ open = (url: string) => window.location.assign(url) }: { open?: (url: string) => void }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [opened, setOpened] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    open(mailtoLink(values));
    setOpened(true);
  }

  const field = (key: keyof Values, label: string, props: { type?: string; autoComplete?: string; rows?: number }) => {
    const Control = props.rows ? 'textarea' : 'input';
    return (
      <div className="field">
        <label htmlFor={`c-${key}`}>{label}</label>
        <Control id={`c-${key}`} name={key} value={values[key]} maxLength={Number(LIMITS[key])}
          aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `c-${key}-e` : undefined}
          onChange={(e) => { setValues({ ...values, [key]: e.target.value }); setOpened(false); }} {...props} />
        {errors[key] && <p id={`c-${key}-e`} className="hint error">{errors[key]}</p>}
      </div>
    );
  };

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {field('name', 'Name', { autoComplete: 'name' })}
      {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
      {field('subject', 'Subject', {})}
      {field('message', 'Message', { rows: 6 })}
      <button type="submit" className="btn primary large">Open in my email app</button>
      <div role="status">
        {opened && (
          <p className="notice ok">
            Your email app should have opened with the message ready to send. If nothing happened, email us at{' '}
            <a href={`mailto:${contactEmail()}`}>{contactEmail()}</a>.
          </p>
        )}
      </div>
    </form>
  );
}
