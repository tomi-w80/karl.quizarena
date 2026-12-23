// Eigenständiger Cloudflare Worker (npx wrangler deploy --config hosting/wrangler.jsonc)
import { handleQuiz } from './worker.js';
import html from '../public/index.html';
export { QuizHub } from './worker.js';
export default { fetch: async (req, env) => await handleQuiz(req, env, html) || new Response('Nicht gefunden', { status: 404 }) };
