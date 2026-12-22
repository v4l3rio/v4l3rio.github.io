import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal, flushSync } from "react-dom";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import type { ResumeData } from "./content";
import "./story-viewer.css";

type Data = ResumeData["sideProjects"];
type Item = Data["items"][number];
type Labels = Data["labels"];
type Slide = Item["slides"][number];

export type StoryViewerProps = {
  items: Item[];
  labels: Labels;
  startIndex: number;
  origin: DOMRect;
  onSeen: (id: string) => void;
  onClose: (index: number) => void;
};

const SLIDE_MS = 5000;
const HOLD_MS = 220;      // press longer than this and it is a hold, not a tap
const SLOP = 8;           // px before a press becomes a drag
const CHROME_HIDE_MS = 450;
/** Time a slide stays: 5 s, longer when there is more to read, longer again where the call to action is. */
const slideDuration = (slide: Slide, last: boolean) => {
  const chars = slide.title.length + slide.text.length;
  return Math.min(9000, SLIDE_MS + Math.max(0, chars - 110) * 40) + (last ? 3000 : 0);
};
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));

const decoded = new Set<string>();
/** Decodes an image off-screen, so a slide never appears half-painted and its timer starts when it is visible. */
function decodeImage(src: string): Promise<void> {
  if (decoded.has(src)) return Promise.resolve();
  const image = new Image();
  image.src = src;
  return (image.decode ? image.decode() : Promise.reject()).catch(() => undefined).then(() => { decoded.add(src); });
}
function useImageReady(src: string) {
  const [ready, setReady] = useState(() => decoded.has(src));
  useEffect(() => {
    if (decoded.has(src)) { setReady(true); return; }
    setReady(false);
    let live = true;
    decodeImage(src).then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [src]);
  return ready;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

const Svg = ({ children }: { children: React.ReactNode }) =>
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const CloseIcon = () => <Svg><path d="M6 6l12 12M18 6 6 18" /></Svg>;
const PauseIcon = () => <Svg><path d="M8 5v14M16 5v14" /></Svg>;
const PlayIcon = () => <Svg><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></Svg>;
const ChevronIcon = ({ dir }: { dir: "left" | "right" }) => <Svg><path d={dir === "left" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} /></Svg>;
const ArrowOut = () => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>;

/** Segmented bars. The active fill is a WAAPI animation: pausing, resuming and the tab going to the background just pause it. */
function Bars({ count, index, active, running, duration, restart, reduced, label, onDone }: {
  count: number; index: number; active: boolean; running: boolean; duration: number; restart: number; reduced: boolean; label: string; onDone: () => void;
}) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const animation = useRef<Animation | null>(null);
  const runningRef = useRef(running);
  const doneRef = useRef(onDone);
  runningRef.current = running;
  doneRef.current = onDone;
  useEffect(() => {
    const element = fillRef.current;
    if (!active || reduced || !element) return;
    const timeline = element.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration, easing: "linear", fill: "both" });
    timeline.pause();
    timeline.onfinish = () => doneRef.current();
    animation.current = timeline;
    if (runningRef.current) timeline.play();
    return () => { timeline.onfinish = null; timeline.cancel(); animation.current = null; };
  }, [active, reduced, index, duration, restart]);
  useEffect(() => {
    if (running) animation.current?.play(); else animation.current?.pause();
  }, [running]);
  return <div className="story-bars" role="img" aria-label={label}>
    {Array.from({ length: count }, (_, i) => <span key={i} className="story-bar">
      <span ref={i === index ? fillRef : undefined} className="story-bar-fill" style={{ transform: i < index || (i === index && (!active || reduced)) ? "scaleX(1)" : "scaleX(0)" }} />
    </span>)}
  </div>;
}

type FaceProps = {
  item: Item; labels: Labels; rel: number; slideIndex: number; isCurrent: boolean; running: boolean; reduced: boolean; restart: number;
  progress: MotionValue<number>; paused: boolean; showPause: boolean;
  onAdvance: () => void; onStep: (delta: 1 | -1) => void; onTogglePause: () => void; onClose: () => void;
};

/** One project as a full story card. Neighbours render slide 0 and are inert until the cube brings them to the front. */
function Face({ item, labels, rel, slideIndex, isCurrent, running, reduced, restart, progress, paused, showPause, onAdvance, onStep, onTogglePause, onClose }: FaceProps) {
  const slide = item.slides[slideIndex];
  const last = slideIndex === item.slides.length - 1;
  const ready = useImageReady(slide.image);
  const shade = useTransform(progress, value => Math.min(0.7, Math.abs(rel - value) * 0.5));
  const style = { "--accent": item.accent, "--on-accent": item.onAccent, "--ground": item.ground, transform: `rotateY(${rel * 90}deg) translateZ(var(--cube-half, 0px))` } as CSSProperties;
  return <div className="story-face" style={style} inert={!isCurrent} aria-hidden={!isCurrent || undefined} data-current={isCurrent}>
    <div className="story-ground" aria-hidden="true" />
    <div key={slideIndex} className={`story-slide is-${slide.layout}`}>
      <div className="story-media">
        <img src={slide.image} alt={slide.alt} draggable={false} decoding="async" data-ready={ready} />
      </div>
      <div className="story-copy">
        <h2>{slide.title}</h2>
        <p>{slide.text}</p>
        {last && item.liveUrl && <a className="story-cta is-secondary" href={item.liveUrl} target="_blank" rel="noopener noreferrer">{labels.liveCta}<ArrowOut /></a>}
      </div>
    </div>
    {/* Outside the keyed slide: the way to the project page stays put on every slide. */}
    <div className="story-actions"><a className="story-cta" href={item.pageUrl}>{labels.cta}</a></div>
    {isCurrent && <div className="story-steps">
      <button type="button" onClick={() => onStep(-1)}>{labels.previous}</button>
      <button type="button" onClick={() => onStep(1)}>{labels.next}</button>
    </div>}
    <div className="story-chrome">
      <Bars count={item.slides.length} index={slideIndex} active={isCurrent} running={running && ready} duration={slideDuration(slide, last)} restart={restart} reduced={reduced} label={labels.progress} onDone={onAdvance} />
      <div className="story-header">
        <img className="story-avatar" src={item.icon} alt="" width="36" height="36" />
        <span className="story-name">{item.name}</span>
        {showPause && <button type="button" className="story-btn" onClick={onTogglePause} aria-label={paused ? labels.play : labels.pause}>{paused ? <PlayIcon /> : <PauseIcon />}</button>}
        <button type="button" className="story-btn" onClick={onClose} aria-label={labels.close}><CloseIcon /></button>
      </div>
    </div>
    <motion.div className="story-shade" aria-hidden="true" style={{ opacity: shade }} />
  </div>;
}

export function StoryViewer({ items, labels, startIndex, origin, onSeen, onClose }: StoryViewerProps) {
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const [pos, setPos] = useState({ p: startIndex, s: 0 });
  const posRef = useRef(pos);
  posRef.current = pos;
  const [restart, setRestart] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [gesturing, setGesturing] = useState(false);
  const [settling, setSettling] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [layoutOrigin, setLayoutOrigin] = useState("50% 50%");

  const viewerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);
  const settlingRef = useRef(false);
  const closingRef = useRef(false);

  // Motion values: the finger writes them directly, nothing re-renders while dragging.
  const progress = useMotionValue(0);            // 0 = settled; +1 = next project in front; -1 = previous
  const ty = useMotionValue(0);                  // swipe-down offset in px
  const shown = useMotionValue(0);               // open/close, 0..1
  const cubeZ = useMotionValue(0);
  const cubeAngle = useTransform(progress, value => -value * 90);
  const dragScale = useTransform(ty, [0, 500], [1, 0.9], { clamp: true });
  const layoutOpacity = useTransform(shown, [0, 1], [0, 1]);
  const layoutScale = useTransform(shown, value => (reduced ? 1 : 0.6 + 0.4 * value));
  const backdropOpacity = useTransform([shown, ty] as MotionValue<number>[], ([open, y]: number[]) => open * (1 - Math.min(1, Math.max(0, y) / 600) * 0.9));

  const item = items[pos.p];
  const slide = item.slides[pos.s];
  const running = !userPaused && !gesturing && !settling && !tabHidden && !reduced;

  // Size of the stage: the cube's depth and the swipe maths both need it.
  const sizeRef = useRef({ w: 1, h: 1 });
  useLayoutEffect(() => {
    const stage = stageRef.current!;
    const measure = () => {
      // Layout size, not getBoundingClientRect: the card is mid-scale while it opens.
      const w = stage.offsetWidth, h = stage.offsetHeight;
      sizeRef.current = { w, h };
      stage.style.setProperty("--cube-half", `${w / 2}px`);
      cubeZ.set(-w / 2);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [cubeZ]);

  // Opens out of the ring it came from.
  useLayoutEffect(() => {
    const rect = layoutRef.current!.getBoundingClientRect();
    setLayoutOrigin(`${origin.left + origin.width / 2 - rect.left}px ${origin.top + origin.height / 2 - rect.top}px`);
  }, [origin]);
  useEffect(() => {
    const controls = animate(shown, 1, { duration: 0.3, ease: [0.23, 1, 0.32, 1] });
    viewerRef.current?.focus({ preventScroll: true });
    return () => controls.stop();
  }, [shown]);

  // Modal: lock scroll, make the page inert. A layout effect, so closing lifts `inert` in the
  // same commit and the ring can take focus back straight away.
  useLayoutEffect(() => {
    const root = document.getElementById("root");
    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    root?.setAttribute("inert", "");
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      root?.removeAttribute("inert");
    };
  }, []);

  useEffect(() => {
    const update = () => setTabHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => { onSeen(item.id); }, [item.id, onSeen]);

  // Preload the next image (next slide, or the first slide of the next project).
  useEffect(() => {
    const next = item.slides[pos.s + 1]?.image ?? items[pos.p + 1]?.slides[0].image;
    if (next) void decodeImage(next);
  }, [item, items, pos]);

  const fadeIn = useCallback(() => {
    if (reducedRef.current && cubeRef.current) animate(cubeRef.current, { opacity: [0, 1] }, { duration: 0.18, ease: "easeOut" });
  }, []);
  const commit = useCallback((next: { p: number; s: number }, crossfade: boolean) => {
    flushSync(() => setPos(next));
    progress.jump(0);
    if (crossfade) fadeIn();
  }, [progress, fadeIn]);

  /** Rotates the cube to a neighbouring project (target 1 / -1) or back to the current one (0). */
  const runCube = useCallback((target: -1 | 0 | 1, velocity = 0, bounce = 0) => {
    const { p } = posRef.current;
    if (reducedRef.current) {
      progress.jump(0);
      if (target !== 0) commit({ p: p + target, s: 0 }, true);
      return;
    }
    settlingRef.current = true;
    setSettling(true);
    animate(progress, target, {
      type: "spring", duration: 0.45, bounce, velocity,
      onComplete: () => {
        settlingRef.current = false;
        setSettling(false);
        if (target !== 0) commit({ p: p + target, s: 0 }, false);
      },
    });
  }, [progress, commit]);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    animate(shown, 0, { duration: 0.18, ease: [0.23, 1, 0.32, 1], onComplete: () => onClose(posRef.current.p) });
  }, [shown, onClose]);

  // Not while the card is still growing out of the ring: a double click on the ring would open and close it.
  const closeFromOutside = () => { if (shown.get() > 0.99) requestClose(); };

  /** via: "tap" and "auto" travel with the cube; "key" is instant (keyboard actions are never animated). */
  const goSlide = useCallback((delta: 1 | -1, via: "tap" | "auto" | "key") => {
    if (closingRef.current || settlingRef.current) return;
    const { p, s } = posRef.current;
    const count = items[p].slides.length;
    const ns = s + delta;
    if (ns >= 0 && ns < count) { setPos({ p, s: ns }); return; }
    if (ns < 0) {
      if (p === 0) { setRestart(value => value + 1); return; }
      if (via === "key") commit({ p: p - 1, s: 0 }, true); else runCube(-1);
      return;
    }
    if (p === items.length - 1) { requestClose(); return; }
    if (via === "key") commit({ p: p + 1, s: 0 }, true); else runCube(1);
  }, [items, runCube, commit, requestClose]);

  const goProject = useCallback((delta: 1 | -1, via: "button" | "key") => {
    if (closingRef.current || settlingRef.current) return;
    const { p } = posRef.current;
    if (p + delta < 0 || p + delta >= items.length) return;
    if (via === "key") commit({ p: p + delta, s: 0 }, true); else runCube(delta);
  }, [items.length, runCube, commit]);

  const onBarDone = useCallback(() => goSlide(1, "auto"), [goSlide]);
  const togglePause = useCallback(() => setUserPaused(value => !value), []);

  // ----- Keyboard -----
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const onControl = !!target.closest("button, a");
    switch (event.key) {
      case "Escape": event.preventDefault(); requestClose(); break;
      case "ArrowRight": event.preventDefault(); event.shiftKey ? goProject(1, "key") : goSlide(1, "key"); break;
      case "ArrowLeft": event.preventDefault(); event.shiftKey ? goProject(-1, "key") : goSlide(-1, "key"); break;
      case "PageDown": event.preventDefault(); goProject(1, "key"); break;
      case "PageUp": event.preventDefault(); goProject(-1, "key"); break;
      case " ": if (!onControl && !reducedRef.current) { event.preventDefault(); togglePause(); } break;
      case "Tab": {
        const focusable = [...viewerRef.current!.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")].filter(element => !element.closest("[inert]") && element.offsetParent !== null);
        if (!focusable.length) { event.preventDefault(); break; }
        const first = focusable[0], lastEl = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || active === viewerRef.current)) { event.preventDefault(); lastEl.focus(); }
        else if (!event.shiftKey && active === lastEl) { event.preventDefault(); first.focus(); }
        break;
      }
    }
  };

  // ----- Pointer: tap zones, hold, swipe between projects, swipe down to close -----
  const gesture = useRef({ id: -1, x0: 0, y0: 0, axis: null as null | "x" | "y", held: false, holdTimer: 0, chromeTimer: 0, baseProgress: 0, baseTy: 0, samples: [] as { x: number; y: number; t: number }[] });

  const velocity = () => {
    const samples = gesture.current.samples;
    const first = samples[0], last = samples[samples.length - 1];
    if (!first || !last || last.t === first.t) return { x: 0, y: 0 };
    return { x: ((last.x - first.x) / (last.t - first.t)) * 1000, y: ((last.y - first.y) / (last.t - first.t)) * 1000 };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (g.id !== -1 || closingRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("a, button")) return;
    g.id = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    g.x0 = event.clientX; g.y0 = event.clientY; g.held = false; g.axis = null;
    g.samples = [{ x: event.clientX, y: event.clientY, t: event.timeStamp }];
    // Catch a settle in flight: the finger takes over from wherever the cube or card is now.
    progress.stop(); ty.stop();
    if (settlingRef.current) { settlingRef.current = false; setSettling(false); }
    g.baseProgress = progress.get(); g.baseTy = ty.get();
    if (Math.abs(g.baseProgress) > 0.002) g.axis = "x";
    else if (g.baseTy > 1) g.axis = "y";
    setGesturing(true);
    if (!g.axis) {
      g.holdTimer = window.setTimeout(() => {
        g.held = true;
        g.chromeTimer = window.setTimeout(() => setChromeHidden(true), CHROME_HIDE_MS);
      }, HOLD_MS);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (event.pointerId !== g.id) return;
    const dx = event.clientX - g.x0, dy = event.clientY - g.y0;
    g.samples.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
    while (g.samples.length > 2 && event.timeStamp - g.samples[0].t > 100) g.samples.shift();
    if (!g.axis) {
      if (Math.hypot(dx, dy) < SLOP) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      window.clearTimeout(g.holdTimer);
    }
    const { w } = sizeRef.current;
    if (g.axis === "x") {
      if (reducedRef.current) return; // No cube under reduced motion; the release still navigates.
      const { p } = posRef.current;
      let value = g.baseProgress - dx / w;
      const blocked = (value > 0 && p === items.length - 1) || (value < 0 && p === 0);
      if (blocked) value *= 0.18; // rubber band at the ends
      progress.set(Math.max(-1, Math.min(1, value)));
    } else {
      const raw = g.baseTy + dy;
      ty.set(raw < 0 ? raw * 0.12 : raw); // down follows the finger 1:1; up barely moves
    }
  };

  const endGesture = () => {
    const g = gesture.current;
    window.clearTimeout(g.holdTimer);
    window.clearTimeout(g.chromeTimer);
    g.id = -1; g.axis = null; g.held = false;
    setGesturing(false);
    setChromeHidden(false);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (event.pointerId !== g.id) return;
    const { w, h } = sizeRef.current;
    const v = velocity();
    const { axis, held } = g;
    const rect = event.currentTarget.getBoundingClientRect();
    endGesture();
    if (axis === "x") {
      const { p } = posRef.current;
      const value = progress.get();
      const velocityProgress = -v.x / w;
      const hasNext = p < items.length - 1, hasPrev = p > 0;
      if (reducedRef.current) {
        const dx = event.clientX - g.x0;
        if (Math.abs(dx) > w * 0.25 || Math.abs(v.x) > 300) { if (dx < 0 && hasNext) runCube(1); else if (dx > 0 && hasPrev) runCube(-1); }
        return;
      }
      const forward = (value > 0.3 || (value > 0.03 && v.x < -300)) && hasNext;
      const backward = (value < -0.3 || (value < -0.03 && v.x > 300)) && hasPrev;
      runCube(forward ? 1 : backward ? -1 : 0, velocityProgress, forward || backward ? 0.1 : 0.2);
    } else if (axis === "y") {
      const offset = ty.get();
      if (offset > h * 0.3 || (v.y > 300 && offset > 20)) {
        if (closingRef.current) return;
        closingRef.current = true;
        if (reducedRef.current) { onClose(posRef.current.p); return; }
        animate(ty, h * 1.1, { type: "spring", duration: 0.4, bounce: 0, velocity: v.y, onComplete: () => onClose(posRef.current.p) });
      } else if (reducedRef.current) ty.set(0);
      else animate(ty, 0, { type: "spring", duration: 0.4, bounce: 0.2, velocity: v.y });
    } else if (!held) {
      // A tap: the left third goes back, the rest goes forward.
      goSlide(event.clientX < rect.left + rect.width / 3 ? -1 : 1, "tap");
    }
  };

  const onPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== gesture.current.id) return;
    endGesture();
    runCube(0); // let go of the cube and the card
    if (reducedRef.current) ty.set(0); else animate(ty, 0, { type: "spring", duration: 0.35, bounce: 0 });
  };

  const faces = useMemo(() => [-1, 0, 1].map(rel => ({ rel, index: pos.p + rel })).filter(face => face.index >= 0 && face.index < items.length), [pos.p, items.length]);
  const announcement = fill(labels.slideOf, { name: item.name, current: pos.s + 1, total: item.slides.length });

  return createPortal(
    <div ref={viewerRef} className="story-viewer" role="dialog" aria-modal="true" aria-label={fill(labels.storyLabel, { name: item.name })}
      tabIndex={-1} data-chrome={chromeHidden ? "hidden" : "shown"} onKeyDown={onKeyDown}>
      <motion.div className="story-backdrop" style={{ opacity: backdropOpacity }} onClick={closeFromOutside} aria-hidden="true" />
      <motion.div ref={layoutRef} className="story-layout" style={{ opacity: layoutOpacity, scale: layoutScale, transformOrigin: layoutOrigin }}
        onClick={event => { if (event.target === event.currentTarget) closeFromOutside(); }}>
        <button type="button" className="story-nav is-prev" onClick={() => goProject(-1, "button")} aria-label={labels.previousProject} aria-disabled={pos.p === 0}><ChevronIcon dir="left" /></button>
        <motion.div className="story-card" style={{ y: ty, scale: dragScale }}>
          <div ref={stageRef} className="story-stage" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}>
            <motion.div ref={cubeRef} className="story-cube" style={{ z: cubeZ, rotateY: cubeAngle }}>
              {faces.map(({ rel, index }) => <Face key={items[index].id} item={items[index]} labels={labels} rel={rel} slideIndex={rel === 0 ? pos.s : 0}
                isCurrent={rel === 0} running={running} reduced={reduced} restart={restart} progress={progress} paused={userPaused} showPause={!reduced}
                onAdvance={onBarDone} onStep={delta => goSlide(delta, "key")} onTogglePause={togglePause} onClose={requestClose} />)}
            </motion.div>
          </div>
        </motion.div>
        <button type="button" className="story-nav is-next" onClick={() => goProject(1, "button")} aria-label={labels.nextProject} aria-disabled={pos.p === items.length - 1}><ChevronIcon dir="right" /></button>
      </motion.div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
    </div>,
    document.body,
  );
}
