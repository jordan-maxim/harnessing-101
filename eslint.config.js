import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', '.claude/worktrees'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // All randomness goes through src/rng.ts; all time comes from the turn counter.
    files: ['src/engine/**', 'src/runner/**', 'bots/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded Rng from src/rng.ts.' },
        { object: 'Date', property: 'now', message: 'Wall-clock time breaks determinism.' },
      ],
    },
  },
  {
    // The renderer only knows the contract and the event log, never the engine.
    files: ['src/render/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/engine', '**/engine/*', '**/runner', '**/runner/*', '**/maps/*', '**/rng', '**/bots/*'],
              message: 'The renderer may import only src/contract.ts and src/render/*.',
            },
          ],
        },
      ],
    },
  },
);
