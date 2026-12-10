import { useRef, useState, type FormEvent } from 'react';

export const CONTACT_ENDPOINT: string = import.meta.env.VITE_CONTACT_ENDPOINT ?? '';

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

/**
 * Posts JSON to the configured form provider. Without one it says so and cannot
 * be sent. Spam is limited by a honeypot field; the provider must enforce its
 * own rate limits and validation, since anything here can be bypassed.
 */
export function ContactForm({ endpoint = CONTACT_ENDPOINT }: { endpoint?: string }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const trap = useRef<HTMLInputElement>(null);
  const active = endpoint !== '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || state === 'sending') return;
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    if (trap.current?.value) return setState('sent');
    setState('sending');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error(String(response.status));
      setValues(EMPTY);
      setState('sent');
    } catch {
      setState('failed');
    }
  }

  const field = (key: keyof Values, label: string, props: { type?: string; autoComplete?: string; rows?: number }) => {
    const Control = props.rows ? 'textarea' : 'input';
    return (
      <div className="field">
        <label htmlFor={`c-${key}`}>{label}</label>
        <Control id={`c-${key}`} name={key} value={values[key]} maxLength={Number(LIMITS[key])} disabled={!active}
          aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `c-${key}-e` : undefined}
          onChange={(e) => setValues({ ...values, [key]: e.target.value })} {...props} />
        {errors[key] && <p id={`c-${key}-e`} className="hint error">{errors[key]}</p>}
      </div>
    );
  };

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {!active && <p className="notice warn">This form is not active yet, so nothing can be sent from it.</p>}
      {field('name', 'Name', { autoComplete: 'name' })}
      {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
      {field('subject', 'Subject', {})}
      {field('message', 'Message', { rows: 6 })}
      <input ref={trap} className="trap" type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button type="submit" className="btn primary large" disabled={!active || state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      <div role="status">
        {state === 'sent' && <p className="notice ok">Thank you. Your message was sent.</p>}
        {state === 'failed' && <p className="notice error">Your message was not sent. Check your connection and try again; your text is still here.</p>}
      </div>
    </form>
  );
}
