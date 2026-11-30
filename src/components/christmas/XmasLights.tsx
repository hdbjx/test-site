import "./christmas.css";

/**
 * CHRISTMAS — a strand of C9 bulbs across the full width of its parent.
 * edge="top": hangs from the parent's top edge. edge="bottom": strung just above the parent's bottom edge.
 * Two glow layers twinkle out of step (odd / even bulbs). Static for reduced-motion visitors.
 * The parent needs position: relative (set in christmas.css for each place it's used).
 */
export function XmasLights({ edge = "top" }: { edge?: "top" | "bottom" }) {
  return (
    <div className="xmas-lights" data-edge={edge} aria-hidden="true">
      <span className="xmas-lights-strand" />
      <span className="xmas-lights-glow xmas-lights-glow-a" />
      <span className="xmas-lights-glow xmas-lights-glow-b" />
    </div>
  );
}
