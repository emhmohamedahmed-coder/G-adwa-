import { $ } from './dom';
import type { Tone } from '../game/session';

const MAX = 3;
export function toast(text: string, tone: Tone = 'info', ms = 2800): void {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = `tst ${tone === 'info' ? '' : tone}`;
  el.textContent = text;
  box.append(el);
  while (box.children.length > MAX) box.firstElementChild!.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, ms + text.length * 25);
}
