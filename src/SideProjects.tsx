import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import type { ResumeData } from "./content";
import type { StoryViewer as StoryViewerComponent } from "./StoryViewer";
import "./stories-section.css";

type Data = ResumeData["sideProjects"];
const SEEN_KEY = "valerio-stories-seen";

/** Seen is tied to the number of screens: adding one brings the colour back, like a new story. */
const seenToken = (item: Data["items"][number]) => `${item.id}:${item.slides.length}`;

const loadViewer = () => import("./StoryViewer");

function readSeen(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
}

/**
 * Side-project story rings. Prerendered, every ring is a plain link to the project page.
 * With JavaScript a plain click opens the story viewer instead; the href still serves
 * cmd/ctrl/shift/middle-click. The seen state lives in localStorage and is read after mount,
 * so the server HTML and the first client render are identical.
 */
export function SideProjects({ data }: { data: Data }) {
  const { heading, intro, labels, items } = data;
  const [mounted, setMounted] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [open, setOpen] = useState<{ index: number; origin: DOMRect; pointer: boolean } | null>(null);
  const [Viewer, setViewer] = useState<typeof StoryViewerComponent | null>(null);
  const rings = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    setMounted(true);
    setSeen(readSeen());
    // Fetch the viewer chunk once the page is idle, so a click opens it without a wait.
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1500));
    idle(() => { void loadViewer(); });
  }, []);

  function markSeen(id: string) {
    const item = items.find(entry => entry.id === id);
    if (!item) return;
    const token = seenToken(item);
    setSeen(previous => {
      if (previous.includes(token)) return previous;
      const next = [...previous, token];
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch { /* The ring just stays unseen next visit. */ }
      return next;
    });
  }

  /** Focus goes back to the ring. Its outline shows only if the story was opened from the keyboard: Escape alone would switch it on. */
  function closeViewer(index: number) {
    const quiet = open?.pointer ?? false;
    flushSync(() => setOpen(null));
    const ring = rings.current[index];
    if (!ring) return;
    if (quiet) {
      ring.dataset.quiet = "";
      ring.addEventListener("blur", () => { delete ring.dataset.quiet; }, { once: true });
    }
    ring.focus();
  }

  async function onRingClick(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const origin = event.currentTarget.getBoundingClientRect();
    const pointer = event.detail > 0; // Enter on the keyboard reports 0.
    try {
      const module = await loadViewer();
      setViewer(() => module.StoryViewer);
      setOpen({ index, origin, pointer });
    } catch {
      location.assign(items[index].pageUrl); // The chunk failed to load: the link still works.
    }
  }

  if (!items.length) return null;
  return <section className="stories-section container" id="side-projects" aria-labelledby="stories-title">
    <div className="stories-copy">
      <h2 id="stories-title">{heading}</h2>
      <p>{intro}</p>
    </div>
    <ul className="story-list" role="list">
      {items.map((item, index) => {
        const isSeen = mounted && seen.includes(seenToken(item));
        return <li key={item.id} className="story-item">
          <a ref={element => { rings.current[index] = element; }} className="story-ring" href={item.pageUrl} data-seen={isSeen ? "true" : "false"}
            style={{ "--ground": item.ground } as CSSProperties}
            aria-label={`${item.name}. ${item.summary}${mounted ? ` ${labels.openStory}` : ""}`}
            aria-haspopup={mounted ? "dialog" : undefined}
            onClick={event => onRingClick(event, index)}>
            <span className="story-ring-disc" aria-hidden="true"><img src={item.icon} alt="" width="80" height="80" decoding="async" /></span>
            <span className="story-ring-name" aria-hidden="true">{labels.screens}</span>
          </a>
          <div className="story-item-copy">
            <h3>{item.name}</h3>
            {item.category && <p className="story-category">{item.category}</p>}
            <p className="story-summary">{item.summary}</p>
            <Button data-stable-hit="" asChild shape="card"><a href={item.pageUrl}><span className="cta-long">{labels.cta}</span><span className="cta-short" aria-hidden="true">{labels.ctaShort}</span><span className="sr-only">: {item.name}</span></a></Button>
          </div>
        </li>;
      })}
    </ul>
    {open && Viewer && <Viewer items={items} labels={labels} startIndex={open.index} origin={open.origin}
      onSeen={markSeen}
      onClose={closeViewer} />}
  </section>;
}
