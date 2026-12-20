import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DesktopOnly, MIN_DESKTOP_WIDTH } from './DesktopOnly';

type Listener = () => void;

/** A matchMedia that answers for one width and lets a test change it. */
function fakeScreen(width: number) {
  const listeners = new Set<Listener>();
  let current = width;
  window.innerWidth = width;
  window.matchMedia = ((query: string) => ({
    get matches() { return current >= Number(/min-width: (\d+)px/.exec(query)![1]); },
    media: query,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  })) as unknown as typeof window.matchMedia;
  return (next: number) => {
    current = next;
    window.innerWidth = next;
    act(() => { listeners.forEach((l) => l()); window.dispatchEvent(new Event('resize')); });
  };
}

afterEach(() => { delete (window as { matchMedia?: unknown }).matchMedia; window.innerWidth = 1024; });

const app = <DesktopOnly><button type="button">The app</button></DesktopOnly>;

describe('desktop-only screen', () => {
  it('shows the app from 1024px up', () => {
    fakeScreen(MIN_DESKTOP_WIDTH);
    render(app);
    expect(screen.getByRole('button', { name: 'The app' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /built for laptops and desktops/ })).toBeNull();
  });

  it('replaces the app on a phone or small tablet, and says how wide the window is', () => {
    fakeScreen(390);
    render(app);
    expect(screen.queryByRole('button', { name: 'The app' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Naviqo is built for laptops and desktops' })).toBeInTheDocument();
    expect(screen.getByText(/at least 1024px wide/)).toBeInTheDocument();
    expect(screen.getByText(/This window is 390px wide/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the website' })).toHaveAttribute('href', '/');
  });

  it('1023px is still too narrow, and the app returns as soon as the window is wide enough', () => {
    const resize = fakeScreen(1023);
    render(app);
    expect(screen.queryByRole('button', { name: 'The app' })).toBeNull();
    resize(1024);
    expect(screen.getByRole('button', { name: 'The app' })).toBeInTheDocument();
    resize(700);
    expect(screen.queryByRole('button', { name: 'The app' })).toBeNull();
    expect(screen.getByText(/This window is 700px wide/)).toBeInTheDocument();
  });

  it('copies the link and confirms it', async () => {
    fakeScreen(390);
    const user = userEvent.setup();
    render(app);
    await user.click(screen.getByRole('button', { name: 'Copy the link' }));
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}${window.location.pathname}`);
    expect(screen.getByRole('status')).toHaveTextContent(/Paste it/);
  });

  it('treats a browser that cannot report its width as having room', () => {
    render(app);
    expect(screen.getByRole('button', { name: 'The app' })).toBeInTheDocument();
  });
});
