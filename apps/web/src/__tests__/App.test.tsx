import { act } from 'react';
import { createRoot } from 'react-dom/client';
import i18n from '@bongo-ai/i18n';
import App, { PHONE_PATTERN, PILOT_API, PILOT_URL, PilotForm, toAsciiDigits } from '../App';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// i18n is a singleton; one test switches to English, so start each in Bangla.
beforeEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('bn-BD');
  });
});

const mount = (node: JSX.Element) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  act(() => createRoot(container).render(node));
  return container;
};

const fillAndSubmit = async (container: HTMLElement, phone = '01711000000') => {
  const set = (name: string, value: string) => {
    container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
  };
  set('name', 'Rahim');
  set('centre', 'Alo Coaching');
  set('phone', phone);
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
};

describe('landing page', () => {
  it('renders in Bangla with the pilot link, and switches to English', () => {
    const container = mount(<App />);

    const h1 = () => container.querySelector('h1')?.textContent;
    expect(h1()).toBe('পদার্থবিজ্ঞানের উত্তরআপনার নোট থেকে');
    expect(document.documentElement.lang).toBe('bn-BD');

    const pilot = container.querySelector<HTMLAnchorElement>('a.button');
    expect(pilot?.getAttribute('href')).toBe(PILOT_URL);
    expect(pilot?.textContent).toBe('পাইলটের জন্য অনুরোধ করুন');
    expect(container.innerHTML).not.toContain('mailto:');

    // Hero, moments, three steps, privacy, not built, FAQ, final action.
    expect(container.querySelectorAll('h2')).toHaveLength(8);
    expect(container.querySelectorAll('details')).toHaveLength(6);
    expect(container.querySelector('.phone')?.textContent).toContain('নমুনা');
    expect(container.querySelector('button.pause')).not.toBeNull();

    // jsdom has no matchMedia, so the page starts light.
    expect(document.documentElement.dataset.theme).toBe('light');
    act(() => container.querySelector<HTMLButtonElement>('button.theme')?.click());
    expect(document.documentElement.dataset.theme).toBe('dark');

    act(() => container.querySelector<HTMLButtonElement>('button.lang')?.click());
    expect(h1()).toBe('Physics answersfrom your notes');
    expect(document.documentElement.lang).toBe('en-US');
    expect(container.querySelector('a.button')?.textContent).toBe('Request a pilot');
  });

  it('starts dark when the system prefers dark', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query.includes('dark') })) as typeof window.matchMedia;
    try {
      mount(<App />);
      expect(document.documentElement.dataset.theme).toBe('dark');
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('pilot form', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('sends a pilot request, thanks the owner and moves focus to the thanks', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 201 });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const container = mount(<PilotForm />);
    await fillAndSubmit(container);

    expect(fetchMock).toHaveBeenCalledWith(PILOT_API, expect.objectContaining({ method: 'POST' }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ name: 'Rahim', centre: 'Alo Coaching', phone: '01711000000', website: '' });
    const done = container.querySelector<HTMLElement>('[role="status"]');
    expect(done).not.toBeNull();
    expect(document.activeElement).toBe(done);
  });

  it('accepts a phone number typed in Bengali digits and sends ASCII digits', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 201 });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const container = mount(<PilotForm />);

    // The browser checks `pattern` with the v flag, anchored to the whole value.
    const pattern = new RegExp(`^(?:${PHONE_PATTERN})$`, 'v');
    expect(pattern.test('০১৭১১-০০০০০০')).toBe(true);
    expect(pattern.test('+880 1711 000000')).toBe(true);
    expect(pattern.test('phone me')).toBe(false);
    expect(container.querySelector('input[name="phone"]')?.getAttribute('pattern')).toBe(PHONE_PATTERN);

    await fillAndSubmit(container, '০১৭১১-০০০০০০');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).phone).toBe('01711-000000');
  });

  it('describes the phone field with a format hint', () => {
    const container = mount(<PilotForm />);
    const phone = container.querySelector('input[name="phone"]')!;
    const hint = document.getElementById(phone.getAttribute('aria-describedby')!);
    expect(hint?.textContent).toContain('০১৭১১');
    // The hint is a description, not part of the label.
    expect(phone.closest('label')?.textContent).toBe('ফোন নম্বর');
  });

  it('asks the owner to check the details when the server rejects them', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400 }) as unknown as typeof fetch;
    const container = mount(<PilotForm />);
    await fillAndSubmit(container);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('ফোন নম্বরটি দেখে');
    // The typed details stay in the form for another try.
    expect(container.querySelector<HTMLInputElement>('input[name="name"]')?.value).toBe('Rahim');
  });

  it('asks the owner to retry later when the network or server fails', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('offline')) as unknown as typeof fetch;
    const container = mount(<PilotForm />);
    await fillAndSubmit(container);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('ইন্টারনেট');

    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 }) as unknown as typeof fetch;
    await fillAndSubmit(container);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('ইন্টারনেট');
  });
});

describe('toAsciiDigits', () => {
  it('converts every Bengali digit and leaves the rest alone', () => {
    expect(toAsciiDigits('০১২৩৪৫৬৭৮৯')).toBe('0123456789');
    expect(toAsciiDigits('+880 17-11')).toBe('+880 17-11');
  });
});
