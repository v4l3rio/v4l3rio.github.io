import { useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

type Props = {
  as?: "article" | "div"; id?: string; className: string; children: ReactNode;
  /** False in the server HTML: without JavaScript nothing is ever folded. */
  ready: boolean;
  /** The technology filter in use, and whether this entry mentions it: a match opens the entry. */
  term?: string | null; match?: boolean;
  name: string; moreLabel: string; lessLabel: string;
};

/**
 * On a phone an entry shows its essentials and a button opens the rest. What folds is decided in CSS
 * (`.is-folded`, phone widths only), so wider screens and print never change.
 */
export function Fold({ as: Tag = "article", id, className, children, ready, term = null, match = false, name, moreLabel, lessLabel }: Props) {
  const [choice, setChoice] = useState<{ term: string | null; open: boolean } | null>(null);
  const open = choice && choice.term === term ? choice.open : match;
  return <Tag id={id} className={`${className} ${ready && !open ? "is-folded" : ""}`.trim()}>
    {children}
    {ready && <button type="button" className="fold-toggle" aria-expanded={open} onClick={event => {
      const entry = event.currentTarget.parentElement!;
      setChoice({ term, open: !open });
      // Closing a long entry from its foot would leave the reader far below it.
      if (open) requestAnimationFrame(() => { if (entry.getBoundingClientRect().top < 0) entry.scrollIntoView({ block: "start" }); });
    }}>{open ? lessLabel : moreLabel}<span className="sr-only">: {name}</span><Icon name="chevron-down" aria-hidden="true" feedback={false} /></button>}
  </Tag>;
}
