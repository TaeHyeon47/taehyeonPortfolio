// Contact form inside the post-office card. Sends through EmailJS (public key in src/content/resume.ko.ts).
import { emailjs as config, profile } from '../content/resume.ko.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Field = 'name' | 'email' | 'subject' | 'message';
const LABELS: Record<Field, string> = { name: '이름', email: '이메일', subject: '제목', message: '내용' };
const MIN: Record<Field, number> = { name: 2, email: 0, subject: 2, message: 10 };

/** Returns an error message per invalid field (empty object = valid). Exported for tests. */
export function validateContact(values: Record<Field, string>): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  for (const field of Object.keys(LABELS) as Field[]) {
    const v = values[field].trim();
    if (!v) errors[field] = `${LABELS[field]}을(를) 입력해 주세요.`;
    else if (v.length < MIN[field]) errors[field] = `${LABELS[field]}은(는) ${MIN[field]}자 이상 입력해 주세요.`;
    else if (field === 'email' && !EMAIL_RE.test(v)) errors[field] = '이메일 형식이 올바르지 않습니다.';
  }
  return errors;
}

export function attachContactForm(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>('form.contact-form');
  if (!form) return;
  const status = form.querySelector<HTMLElement>('.contact-form__status')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const values = Object.fromEntries((Object.keys(LABELS) as Field[]).map((f) => [f, String(data.get(f) ?? '')])) as Record<Field, string>;
    const errors = validateContact(values);
    for (const field of Object.keys(LABELS) as Field[]) {
      const input = form.elements.namedItem(field) as HTMLInputElement;
      input.setAttribute('aria-invalid', errors[field] ? 'true' : 'false');
      input.setCustomValidity(errors[field] ?? '');
    }
    const first = Object.values(errors)[0];
    if (first) {
      status.textContent = first;
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    submit.disabled = true;
    status.textContent = '보내는 중…';
    try {
      const emailjs = await import('@emailjs/browser');
      await emailjs.send(config.serviceId, config.templateId, values, { publicKey: config.publicKey });
      form.reset();
      status.textContent = '메일을 보냈습니다. 곧 회신 드리겠습니다. 감사합니다!';
    } catch {
      status.textContent = `전송에 실패했습니다. ${profile.email} 로 직접 메일을 보내 주세요.`;
    } finally {
      submit.disabled = false;
    }
  });
}
