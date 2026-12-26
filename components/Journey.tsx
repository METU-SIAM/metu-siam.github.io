"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ANKARA, scene, seg, type Label } from "./journeyScene";
import { cosmos, flight, FLIGHT, START } from "./cosmos";
import styles from "./Journey.module.css";


/** The only two names on the map. */
const NAMES: Label[] = [ANKARA, { text: "Institute of Applied Mathematics", at: [0, 0, 14], from: 2.75, to: 3.4 }];

/**
 * The home page comes with a beam of light, past the galaxies and through the Milky Way, down to the building of the institute, and in through a window of the top floor. Each child marked data-chapter is one stop. The text is
 * complete without the picture, and with reduced motion every stop shows one still picture.
 */
export function Journey({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), names = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, cv = canvas.current!, gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" }); if (!gl) return;
    let s = scene(gl); if (!s) return; let space = cosmos(gl), born = 0, was = 0, speed = 0; el.dataset.live = "";
    const chapters = Array.from(el.querySelectorAll<HTMLElement>("[data-chapter]")), texts = chapters.slice(0, -1).map((c) => c.firstElementChild as HTMLElement), tags = Array.from(names.current!.children) as HTMLElement[], media = matchMedia("(prefers-reduced-motion: reduce)"), stop = new AbortController();
    let raf = 0, z = NaN, t = 8, last = 0, on = 0, q = 1, time = 0, count = 0, drawn = "", fresh = 0; const files: Record<string, unknown> = {};
    const get = async (n: "world" | "metu") => { try { const r = await fetch(`/map/${n}.json`, { signal: stop.signal }); if (!r.ok) return; files[n] = await r.json(); give(n); } catch { /* the text does not need the map */ } };
    const give = (n: string) => { if (!s || !files[n]) return; if (n === "world") s.world(files[n] as never); else s.metu(files[n] as never); fresh++; };
    get("world").then(() => get("metu"));

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame); const still = media.matches, box = el.getBoundingClientRect(), h = cv.clientHeight, w = cv.clientWidth;
      if (box.bottom > 68) document.documentElement.dataset.story = ""; else delete document.documentElement.dataset.story;
      if (box.bottom < 0 || !w || !h || !s || gl.isContextLost()) { last = 0; return; }
      const gap = last ? ms - last : 16, dt = Math.min(0.05, gap / 1000), mid = innerHeight / 2; last = ms;
      // Which stop is in the middle, with a rest at every stop
      const c = chapters.map((p) => { const r = p.getBoundingClientRect(); return Math.min(r.top + r.height / 2, r.top + mid); }); let to = 0;
      c.forEach((y, i) => { if (y <= mid) to = i + (i + 1 < c.length ? seg((mid - y) / (c[i + 1] - y), 0.16, 0.9) : 0); }); if (still) to = Math.round(to); to -= 1; // -1 is the first picture in space, 0 is the earth
      z = Number.isNaN(z) || still || Math.abs(to - z) > 1.6 ? to : z + (to - z) * (1 - Math.exp(-dt * 6)); on = still ? 1 : Math.min(1, on + dt / 1.4); if (!still) t += dt; born = still ? 1 : Math.min(1, born + dt / 1.1); const sec = z < 0 ? START + (FLIGHT - START) * (1 + z) : FLIGHT, L = flight(sec), away = !!space && z < -0.002; speed += (Math.min(30, Math.abs(L - (was || L)) / Math.max(dt, 0.004)) - speed) * 0.35; was = L; if (away) on = 1;
      if (!still && gap < 200) { time += gap; if (++count === 45) { if (time / count > 24 && q > 0.55) q *= 0.8; time = count = 0; } } // fewer pixels on a slow machine
      const k = Math.min(Math.min(2, devicePixelRatio || 1), Math.sqrt(2.6e6 / (w * h))) * q, W = Math.round(w * k), H = Math.round(h * k);
      const key = [W, H, z, fresh].join(); if (still && key === drawn) return; drawn = key; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const v = s.draw(Math.max(0, z), t, W, H, on * on * (3 - 2 * on), still, away ? L - flight(FLIGHT) : 0, away ? (shift, F) => space?.draw(sec, born, still ? 0 : speed, t, W, H, shift, F) : undefined); el.style.setProperty("--lit", seg(z, 4.84, 4.95).toFixed(3)); el.style.setProperty("--shade", (1 - seg(z, 4.35, 4.7)).toFixed(3));
      texts.forEach((b, i) => { const o = 1 - seg(Math.abs(z + 1 - i), 0.12, 0.42); b.style.opacity = String(o); b.style.visibility = o < 0.02 ? "hidden" : ""; });
      NAMES.forEach((l, i) => { const b = tags[i]; const a = seg(z, l.from, l.from + 0.18) * (1 - seg(z, l.to, l.to + 0.18)), p = a > 0.01 ? v.place(l.at) : null; b.style.opacity = p ? a.toFixed(3) : "0"; if (p) b.style.transform = `translate(${(p[0] * h).toFixed(1)}px,${(p[1] * h).toFixed(1)}px)`; });
    };
    const lost = (e: Event) => e.preventDefault(), again = () => { s = scene(gl); space = cosmos(gl); give("world"); give("metu"); drawn = ""; };
    cv.addEventListener("webglcontextlost", lost); cv.addEventListener("webglcontextrestored", again); raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); stop.abort(); cv.removeEventListener("webglcontextlost", lost); cv.removeEventListener("webglcontextrestored", again); delete el.dataset.live; delete document.documentElement.dataset.story; texts.forEach((b) => b.removeAttribute("style")); el.style.removeProperty("--lit"); el.style.removeProperty("--shade"); };
  }, []);
  return (
    <div className={styles.story} ref={root}>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.stage}>
          <canvas className={styles.canvas} ref={canvas} />
          <div ref={names} className={styles.names}>{NAMES.map((n) => <span key={n.text}>{n.text}</span>)}</div>
          <span className={styles.shade} />
        </div>
      </div>
      {children}
    </div>
  );
}
export function Stop({ title, children }: { title: string; children: ReactNode }) {
  return <section className={styles.chapter} data-chapter><div className="container"><h2 className={styles.title}>{title}</h2><p className={styles.text}>{children}</p></div></section>;
}
