import { useEffect, useRef } from "react";
import { sampleDotLens } from "../lib/dotLens";

/** Decorative, section-local pointer field. The canvas never receives input. */
export default function InteractiveDotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvasRef.current;
    const parent = element?.parentElement?.parentElement;
    const drawingContext = element?.getContext("2d");
    if (!element || !parent || !drawingContext) return;

    const canvas = element;
    const owner = parent;
    const context = drawingContext;
    // One tiny cached glow texture keeps the lens highlights soft without per-dot blurs.
    const glowTexture = document.createElement("canvas");
    glowTexture.width = glowTexture.height = 48;
    const glowContext = glowTexture.getContext("2d");
    if (glowContext) {
      const gradient = glowContext.createRadialGradient(24, 24, 0, 24, 24, 24);
      gradient.addColorStop(0, "rgba(231, 177, 255, 0.75)");
      gradient.addColorStop(0.28, "rgba(198, 140, 251, 0.36)");
      gradient.addColorStop(1, "rgba(163, 98, 232, 0)");
      glowContext.fillStyle = gradient;
      glowContext.fillRect(0, 0, 48, 48);
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const cursor = { clientX: 0, clientY: 0, inside: false, down: false, x: 0, y: 0, strength: 0, zoom: 0 };
    let visible = false;
    let animation = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let pixelRatio = 1;

    function draw() {
      const bounds = owner.getBoundingClientRect();
      const width = bounds.width;
      const height = Math.min(bounds.height, window.innerHeight + 36);
      const sectionOffset = Math.max(0, Math.min(bounds.height - height, -bounds.top - 18));
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      if (width <= 0 || height <= 0) return;

      if (width !== canvasWidth || height !== canvasHeight || ratio !== pixelRatio) {
        canvasWidth = width;
        canvasHeight = height;
        pixelRatio = ratio;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.height = `${height}px`;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      canvas.style.transform = `translateY(${sectionOffset}px)`;
      context.clearRect(0, 0, width, height);

      const gap = width < 640 ? 19 : 22;
      const radius = Math.max(145, Math.min(360, width * 0.36)) * (1 + 0.12 * cursor.zoom);
      const strength = (1.25 + 0.5 * cursor.zoom) * cursor.strength;
      const time = reducedMotion.matches ? 0 : elapsed / 1000;
      // Include neighboring rows: a curved lattice can move dots into the visible slice.
      const margin = Math.ceil(radius * 0.28 + gap);
      const firstRow = Math.max(0, Math.floor((sectionOffset - margin) / gap));
      const lastRow = Math.min(Math.ceil(bounds.height / gap), Math.ceil((sectionOffset + height + margin) / gap));

      for (let row = firstRow; row <= lastRow; row++) {
        const y = row * gap + gap / 2;
        const verticalFade = Math.min(1, Math.max(0, y / 110), Math.max(0, (bounds.height - y) / 110));
        if (verticalFade <= 0) continue;

        for (let x = gap / 2; x < width; x += gap) {
          const driftX = reducedMotion.matches ? 0 : 1.3 * Math.sin(y / 95 + time * 0.42);
          const driftY = reducedMotion.matches ? 0 : 1.6 * Math.sin(x / 122 - y / 175 + time * 0.56);
          const dx = x + driftX - cursor.x;
          const dy = y + driftY - cursor.y;
          const distance = Math.hypot(dx, dy);
          const lens = sampleDotLens(distance, radius, strength);
          const pointX = cursor.x + dx * lens.magnification;
          const pointY = cursor.y + dy * lens.magnification;
          const glow = Math.max(0, 1 - Math.hypot(pointX - cursor.x, pointY - cursor.y) / radius * 1.03);
          const illumination = glow * glow * cursor.strength;
          const ambient = 0.5 + 0.5 * Math.sin(x / 190 - y / 260 + time * 0.35);
          const edgeFade = Math.min(1, x / 44, (width - x) / 44);
          const opacity = (0.13 + 0.1 * ambient + 0.62 * illumination) * verticalFade * edgeFade;
          const dotRadius = 1.8 * lens.particleScale;

          if (illumination > 0.08 && glowContext) {
            const haloRadius = dotRadius * 3.6;
            context.globalAlpha = illumination * verticalFade * edgeFade * 0.8;
            context.drawImage(glowTexture, pointX - haloRadius, pointY - sectionOffset - haloRadius, haloRadius * 2, haloRadius * 2);
          }
          context.fillStyle = illumination > 0.3 ? "#edc2ff" : "#d895f0";
          context.globalAlpha = Math.min(0.8, opacity);
          context.beginPath();
          context.arc(pointX, pointY - sectionOffset, dotRadius, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalAlpha = 1;
    }

    function frame(now: number) {
      if (!lastFrame) lastFrame = now - 1000 / 30;
      const delta = now - lastFrame;
      if (delta >= (cursor.inside || cursor.strength > 0.01 ? 15 : 32)) {
        lastFrame = now;
        const step = Math.min(delta, 80);
        elapsed += step;
        const bounds = owner.getBoundingClientRect();
        const targetX = cursor.clientX - bounds.left;
        const targetY = cursor.clientY - bounds.top;
        const active = cursor.inside && targetX >= 0 && targetX <= bounds.width && targetY >= 0 && targetY <= bounds.height;
        const settle = 1 - Math.exp(-step / 85);

        cursor.x += (targetX - cursor.x) * settle;
        cursor.y += (targetY - cursor.y) * settle;
        cursor.strength += ((active ? 1 : 0) - cursor.strength) * settle;
        cursor.zoom += ((active && cursor.down ? 1 : 0) - cursor.zoom) * settle;
        draw();
      }
      animation = window.requestAnimationFrame(frame);
    }

    function updateAnimation() {
      const active = visible && !document.hidden && !reducedMotion.matches;
      if (active && !animation) {
        animation = window.requestAnimationFrame(frame);
      } else if (!active) {
        window.cancelAnimationFrame(animation);
        animation = 0;
        lastFrame = 0;
        cursor.inside = false;
        cursor.down = false;
        cursor.strength = 0;
        cursor.zoom = 0;
        if (visible) draw();
      }
    }

    function move(event: PointerEvent) {
      if (reducedMotion.matches || !finePointer.matches || event.pointerType === "touch") return;
      cursor.clientX = event.clientX;
      cursor.clientY = event.clientY;
      if (cursor.strength < 0.01) {
        const bounds = owner.getBoundingClientRect();
        cursor.x = event.clientX - bounds.left;
        cursor.y = event.clientY - bounds.top;
      }
      cursor.inside = true;
    }

    function leave() {
      cursor.inside = false;
      cursor.down = false;
    }

    function press(event: PointerEvent) {
      if (reducedMotion.matches || !finePointer.matches || event.pointerType === "touch" || event.button !== 0) return;
      move(event);
      cursor.down = true;
    }

    function release() {
      cursor.down = false;
    }

    function refreshStaticFrame() {
      if (visible && !animation) draw();
    }

    const resizeObserver = new ResizeObserver(draw);
    resizeObserver.observe(owner);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) draw();
      updateAnimation();
    });
    visibilityObserver.observe(owner);

    owner.addEventListener("pointermove", move, { passive: true });
    owner.addEventListener("pointerleave", leave);
    owner.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    window.addEventListener("blur", leave);
    window.addEventListener("scroll", refreshStaticFrame, { passive: true });
    document.addEventListener("visibilitychange", updateAnimation);
    reducedMotion.addEventListener("change", updateAnimation);
    draw();

    return () => {
      window.cancelAnimationFrame(animation);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      owner.removeEventListener("pointermove", move);
      owner.removeEventListener("pointerleave", leave);
      owner.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", leave);
      window.removeEventListener("scroll", refreshStaticFrame);
      document.removeEventListener("visibilitychange", updateAnimation);
      reducedMotion.removeEventListener("change", updateAnimation);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <canvas ref={canvasRef} className="interactive-dot-field block w-full" />
    </div>
  );
}
