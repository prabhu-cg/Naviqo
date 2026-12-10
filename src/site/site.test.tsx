import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { FEATURES as ENTITLEMENTS, type Feature as Entitlement } from '../config/entitlements';
import { ContactForm, validate } from './components/ContactForm';
import { FEATURES } from './content/features';

describe('feature availability matches the application', () => {
  it('only offers as free and available what the app grants for free', () => {
    for (const f of FEATURES.filter((x) => x.entitlement)) {
      expect(ENTITLEMENTS[f.entitlement as Entitlement], f.name).toBe(f.plan);
    }
  });

  it('never presents a Pro feature as available', () => {
    expect(FEATURES.filter((f) => f.plan === 'pro' && f.status === 'available')).toEqual([]);
  });
});

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), 'Sam');
  await user.type(screen.getByLabelText('Email'), 'sam@example.com');
  await user.type(screen.getByLabelText('Subject'), 'Hello');
  await user.type(screen.getByLabelText('Message'), 'A question about menus.');
}

describe('contact form', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('validates every field', () => {
    expect(Object.keys(validate({ name: ' ', email: 'nope', subject: '', message: 'short' }))).toEqual(['name', 'email', 'subject', 'message']);
  });

  it('does not send invalid input', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    const user = userEvent.setup();
    render(<ContactForm endpoint="https://forms.test/x" />);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByLabelText('Name')).toHaveFocus();
    expect(send).not.toHaveBeenCalled();
  });

  it('reports success and clears, and reports failure and keeps the text', async () => {
    const send = vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValueOnce({ ok: true });
    vi.stubGlobal('fetch', send);
    const user = userEvent.setup();
    render(<ContactForm endpoint="https://forms.test/x" />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByRole('status')).toHaveTextContent('was not sent');
    expect(screen.getByLabelText('Name')).toHaveValue('Sam');
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByRole('status')).toHaveTextContent('was sent');
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(JSON.parse(send.mock.calls[1][1].body)).toMatchObject({ email: 'sam@example.com' });
  });
});
