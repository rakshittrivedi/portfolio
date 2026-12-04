export const SITE_TITLE = 'Signal Express — Rakshit Trivedi';

export function mountApp(root: HTMLElement | null): void {
  if (!root) {
    return;
  }

  root.innerHTML = `
    <main id="main-content" class="signal-express-shell">
      <p>Signal Express — Track laid. Boarding opens soon.</p>
    </main>
  `;
}

if (typeof document !== 'undefined') {
  mountApp(document.querySelector<HTMLElement>('#app'));
}
