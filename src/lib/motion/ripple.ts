/**
 * A ring of ink where a press came down: a span of `className` appended to
 * `host`, centred on the press and a little over twice the host's size, which
 * the class's own animation spreads and fades (links.css, .bio-ripple;
 * globals.css, .footer-ripple). It goes when its animation ends, or after
 * `life` ms if that never comes. The host clips it (overflow: hidden).
 */
export function dropRipple(host: HTMLElement, at: { clientX: number; clientY: number }, className: string, life = 1200): HTMLElement {
  const box = host.getBoundingClientRect();
  const ring = document.createElement("span");
  ring.className = className;
  ring.setAttribute("aria-hidden", "true");
  const size = Math.max(box.width, box.height) * 2.2;
  ring.style.width = ring.style.height = `${size}px`;
  ring.style.left = `${at.clientX - box.left - size / 2}px`;
  ring.style.top = `${at.clientY - box.top - size / 2}px`;
  host.appendChild(ring);
  const gone = () => ring.remove();
  ring.addEventListener("animationend", gone, { once: true });
  window.setTimeout(gone, life);
  return ring;
}
