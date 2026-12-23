import { createEngine } from './engine.js';

const engine = createEngine();
onmessage = ({ data: { n, name, args } }) => postMessage({ n, out: engine[name](args || {}) });
