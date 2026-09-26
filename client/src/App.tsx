import { useEffect, useState } from 'react';
import { APP_NAME, type HealthResponse } from '@runecrawl/shared';

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  return (
    <main className="splash">
      <h1>{APP_NAME}</h1>
      <p>The dungeon is being dug. Come back soon, adventurer.</p>
      <p className="status">Server: {health ? health.status : '...'}</p>
    </main>
  );
}
