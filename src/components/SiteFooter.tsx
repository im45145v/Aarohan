import { FEST } from "@/data/fest";
import { SlashMark } from "./Wordmark";

/** Glass footer, desktop only (the mobile tab bar sits where it would be). */
export function SiteFooter() {
  return (
    <footer className="site-footer glass">
      <p className="d">The game is on.</p>
      <SlashMark />
      <p>
        Hosted by {FEST.host} · {FEST.venue}
      </p>
    </footer>
  );
}
