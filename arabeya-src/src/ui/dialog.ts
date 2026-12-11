// ================= نوافذ الاختيار (ترجع Promise بالاختيار) =================
import { $, esc } from './dom';

export interface Choice<T> {
  label: string;
  sub?: string;
  price?: string;
  tone?: 'good' | 'bad' | 'main';
  disabled?: boolean;
  value: T;
  /** زرارين جنب بعض (أصلي/تقليد) */
  pairWithNext?: boolean;
}

let closeCurrent: (() => void) | null = null;

export function isOpen() { return !$('#dialog').hidden; }

export function choose<T>(title: string, bodyHtml: string, choices: Choice<T>[], cancel?: { label: string; value: T }): Promise<T> {
  closeCurrent?.();
  const root = $('#dialog'), btns = $('#dButtons');
  $('#dTitle').textContent = title;
  $('#dBody').innerHTML = bodyHtml;
  btns.innerHTML = '';
  root.hidden = false;
  return new Promise<T>((resolve) => {
    let done = false;
    const finish = (v: T) => { if (done) return; done = true; root.hidden = true; closeCurrent = null; resolve(v); };
    const mk = (c: Choice<T>) => {
      const b = document.createElement('button');
      b.innerHTML = `<span>${esc(c.label)}${c.sub ? `<br><small>${esc(c.sub)}</small>` : ''}</span>${c.price ? `<b>${esc(c.price)}</b>` : ''}`;
      if (c.tone) b.className = c.tone;
      b.disabled = !!c.disabled;
      b.onclick = () => finish(c.value);
      return b;
    };
    for (let i = 0; i < choices.length; i++) {
      const c = choices[i]!;
      if (c.pairWithNext && choices[i + 1]) {
        const row = document.createElement('div');
        row.className = 'pair';
        row.append(mk(c), mk(choices[++i]!));
        btns.append(row);
      } else btns.append(mk(c));
    }
    if (cancel) { const b = mk({ ...cancel, tone: undefined }); b.style.justifyContent = 'center'; btns.append(b); }
    closeCurrent = () => cancel && finish(cancel.value);
    (btns.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus({ preventScroll: true });
  });
}

/** رسالة فيها زرار واحد */
export const alertBox = (title: string, bodyHtml: string, ok = 'ماشي') => choose(title, bodyHtml, [{ label: ok, value: true, tone: 'main' }]);

/** خطوات التصليح بتظهر واحدة ورا التانية */
export async function playSteps(title: string, steps: readonly string[], onStep?: (i: number) => void, perStep = 650): Promise<void> {
  const root = $('#dialog');
  $('#dTitle').textContent = title;
  $('#dBody').innerHTML = `<ul class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
  $('#dButtons').innerHTML = '';
  root.hidden = false;
  const lis = [...root.querySelectorAll('.steps li')];
  for (let i = 0; i < lis.length; i++) {
    await new Promise((r) => setTimeout(r, perStep));
    lis[i]!.classList.add('done');
    onStep?.(i);
  }
  await new Promise((r) => setTimeout(r, 350));
  root.hidden = true;
}
