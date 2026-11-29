/* global console, process */
// Loads the TypeScript sources through Vite's SSR loader, so no extra runner is needed.
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
let failures = 0;
try {
  const { runMatch } = await server.ssrLoadModule('/src/runner/runMatch.ts');
  const { maps } = await server.ssrLoadModule('/src/maps/index.ts');
  const { bots } = await server.ssrLoadModule('/bots/index.ts');
  const lineup = ['hunter', 'hunter', 'hunter', 'wanderer'].map((name) => bots[name]);

  for (let seed = 1; seed <= 100; seed++) {
    try {
      const { events } = runMatch(lineup, seed, 5000, maps['arena-30'], { powerUps: true });
      const destroyed = new Set();
      for (const event of events) {
        if (event.type === 'TankDestroyed') destroyed.add(event.tankId);
        if (event.type === 'PowerUpCollected' && destroyed.has(event.tankId)) {
          throw new Error(`destroyed ${event.tankId} collected ${event.powerUpId} at tick ${event.turn}`);
        }
      }
    } catch (error) {
      failures++;
      console.error(`seed ${seed}: ${error instanceof Error ? error.message : error}`);
    }
  }
} finally {
  await server.close();
}
if (failures > 0) {
  console.error(`simulate: ${failures} of 100 seeds failed`);
  process.exit(1);
}
console.log('simulate: 100 seeds ok');
