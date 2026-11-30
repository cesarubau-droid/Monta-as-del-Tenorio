/**
 * Lógica del visor ampliado (<dialog class="lb">), compartida por CabinGallery y GalleryTabs.
 * El marcado y los estilos están en components/Lightbox.astro.
 */
export interface LightboxItem {
  src: string;
  w?: number;
  h?: number;
  alt: string;
  caption: string;
}

/** Lee los datos de una foto desde los atributos data-* (src, w, h, alt, caption). */
export function readItem(el: HTMLElement): LightboxItem {
  const d = el.dataset;
  return {
    src: d.src ?? '',
    w: d.w ? Number(d.w) : undefined,
    h: d.h ? Number(d.h) : undefined,
    alt: d.alt ?? '',
    caption: d.caption ?? d.alt ?? '',
  };
}

/**
 * Conecta un <dialog data-lb> y devuelve open(items, start).
 * onClose recibe el índice de la última foto vista (para devolver el foco).
 */
export function createLightbox(dialog: HTMLDialogElement, onClose?: (index: number) => void) {
  const img = dialog.querySelector<HTMLImageElement>('[data-lb-img]')!;
  const caption = dialog.querySelector('[data-lb-caption]');
  const counter = dialog.querySelector('[data-lb-n]');
  const totalEl = dialog.querySelector('[data-lb-total]');
  const prev = dialog.querySelector<HTMLElement>('[data-lb-prev]');
  const next = dialog.querySelector<HTMLElement>('[data-lb-next]');
  let items: LightboxItem[] = [];
  let index = 0;

  const show = (i: number) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    img.src = it.src;
    img.alt = it.alt;
    if (it.w) img.width = it.w;
    if (it.h) img.height = it.h;
    if (caption) caption.textContent = it.caption;
    if (counter) counter.textContent = String(index + 1);
  };

  const open = (list: LightboxItem[], start: number) => {
    items = list;
    if (totalEl) totalEl.textContent = String(items.length);
    if (prev) prev.hidden = items.length < 2;
    if (next) next.hidden = items.length < 2;
    show(start);
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
  };

  dialog.querySelector('[data-lb-close]')?.addEventListener('click', () => dialog.close());
  prev?.addEventListener('click', () => show(index - 1));
  next?.addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (items.length < 2) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
  });
  // Click en la zona oscura (no en la foto ni en un botón) lo cierra
  dialog.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (el === dialog || el.classList.contains('lb__inner')) dialog.close();
  });
  // Deslizar con el dedo a izquierda o derecha
  let x0: number | null = null;
  dialog.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  dialog.addEventListener('pointerup', (e) => {
    if (x0 === null || items.length < 2) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    onClose?.(index);
  });

  return { open };
}
