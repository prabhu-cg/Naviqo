import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { FEATURES as ENTITLEMENTS, isProPreview, type Feature as Entitlement } from '../config/entitlements';
import { ContactForm, mailtoLink, validate } from './components/ContactForm';
import { FEATURES } from './content/features';
import { contactEmail } from './content/site';

describe('feature availability matches the application', () => {
  it('only offers as free and available what the app grants for free', () => {
    for (const f of FEATURES.filter((x) => x.entitlement)) {
      expect(ENTITLEMENTS[f.entitlement as Entitlement], f.name).toBe(f.plan);
    }
  });

  it('only labels a feature a Pro preview if the application really opens it', () => {
    for (const f of FEATURES.filter((x) => x.entitlement)) {
      const open = isProPreview(f.entitlement as Entitlement);
      expect(f.status === 'preview', f.name).toBe(open);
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

  it('does not open an email for invalid input', async () => {
    const open = vi.fn();
    const user = userEvent.setup();
    render(<ContactForm open={open} />);
    await user.click(screen.getByRole('button', { name: 'Open in my email app' }));
    expect(screen.getByLabelText('Name')).toHaveFocus();
    expect(open).not.toHaveBeenCalled();
  });

  it('opens a ready-made email to the site address', async () => {
    const open = vi.fn();
    const user = userEvent.setup();
    render(<ContactForm open={open} />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: 'Open in my email app' }));
    expect(open).toHaveBeenCalledOnce();
    const url = new URL(open.mock.calls[0][0]);
    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe(contactEmail());
    expect(url.searchParams.get('subject')).toBe('Hello');
    expect(url.searchParams.get('body')).toContain('A question about menus.');
    expect(url.searchParams.get('body')).toContain('sam@example.com');
    expect(screen.getByRole('status')).toHaveTextContent(contactEmail());
  });

  it('cannot be tricked into addressing another recipient', () => {
    const url = mailtoLink({ name: 'x', email: 'a@b.co', subject: 'hi&cc=evil@x.com', message: 'm\nBcc: evil@x.com' });
    expect(new URL(url).searchParams.get('cc')).toBeNull();
    expect(url.split('?')[0]).toBe(`mailto:${contactEmail()}`);
  });
});
