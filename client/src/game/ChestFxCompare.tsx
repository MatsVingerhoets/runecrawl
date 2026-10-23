import { useState } from 'react';
import { BURST_STYLE, BURST_STYLES } from './chestBurst';

/**
 * Dev `/preview?scene=chestfx` (anim-01-chest-open, owner 2026-10-22: "i want to try all of them … i would like to have a
 * side by side"): every chest-opening style at once, each in its own walk preview (`&bare=1&auto=1`) that opens the chest,
 * shows the card and starts again. "Restart together" reloads them all so they play in step.
 */
export default function ChestFxCompare() {
  const [run, setRun] = useState(0);
  const room = new URLSearchParams(window.location.search).get('room') ?? 'sewers-0-2';
  return (
    <main className="chestfx">
      <div className="chestfx-bar">
        <span>Chest opening — every style on a loop (the item is random each time)</span>
        <button type="button" onClick={() => setRun((n) => n + 1)}>Restart together</button>
      </div>
      <div className="chestfx-grid">
        {BURST_STYLES.map((style) => (
          <section key={`${style}-${run}`} className="chestfx-cell">
            <h2>{BURST_STYLE[style].label}</h2>
            <iframe title={BURST_STYLE[style].label} src={`/preview?scene=walk&bare=1&auto=1&zoom=2&room=${room}&burst=${style}`} />
          </section>
        ))}
      </div>
    </main>
  );
}
