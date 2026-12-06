import { prefersReducedMotion } from '../../lib/reduced-motion';
import './sound.css';

const soundAssets = import.meta.glob<string>('../../../assets/**/ambient.mp3', {
  eager: true,
  import: 'default',
});

/**
 * Returns true strictly when ambient audio asset exists and reduced motion is off (`M11-T04`).
 */
export function shouldRenderSoundToggle(
  assetUrl: string | undefined,
  reducedMotion: boolean,
): boolean {
  return Boolean(assetUrl && assetUrl.length > 0 && !reducedMotion);
}

export interface SoundHandle {
  button: HTMLButtonElement;
  destroy: () => void;
}

/**
 * Mounts optional ambient sound loop toggle if `ambient.mp3` exists and reduced motion is off.
 * Returns `null` cleanly otherwise so no dead control is ever rendered.
 */
export function mountSoundToggle(
  container: HTMLElement,
  overrideAssetUrl?: string,
): SoundHandle | null {
  const assetUrl = overrideAssetUrl ?? Object.values(soundAssets)[0];
  if (!shouldRenderSoundToggle(assetUrl, prefersReducedMotion())) {
    return null;
  }

  const audio = new Audio(assetUrl);
  audio.loop = true;
  audio.muted = true;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sound-toggle';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', 'Toggle ambient cabin sound');
  btn.textContent = '🔇';

  let unmuted = false;
  const onClick = (): void => {
    unmuted = !unmuted;
    btn.setAttribute('aria-pressed', String(unmuted));
    btn.textContent = unmuted ? '🔊' : '🔇';
    if (unmuted) {
      audio.muted = false;
      void audio.play().catch(() => {});
    } else {
      audio.pause();
      audio.muted = true;
    }
  };

  btn.addEventListener('click', onClick);
  container.appendChild(btn);

  return {
    button: btn,
    destroy() {
      btn.removeEventListener('click', onClick);
      audio.pause();
      btn.remove();
    },
  };
}
