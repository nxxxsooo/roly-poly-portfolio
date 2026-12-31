import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('../../', import.meta.url));
const [mode, ...args] = process.argv.slice(2);
const { values: flags } = parseArgs({ args, options: {
  output: { type: 'string' },
  expression: { type: 'string' },
  view: { type: 'string' },
  hat: { type: 'string' },
  arms: { type: 'string' },
  size: { type: 'string' },
  turn: { type: 'string' },
  background: { type: 'string' },
  jobs: { type: 'string' },
  preview: { type: 'boolean' },
} });

const stem = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
if (mode !== 'render' && mode !== 'export') throw new Error('Use figure:render or figure:export');
const out = flags.output ?? (mode === 'export' ? 'assets/figure/models' : '.local/figure-renders');
const jobs = mode === 'export'
  ? [
    { name: 'roly-poly-navy', hat: 'cap' },
    { name: 'roly-poly-lime', hat: 'bucket' },
    { name: 'roly-poly-navy-full-arms', hat: 'cap', arms: 'full' },
  ].map((job) => ({ ...job, preview: flags.preview }))
  : flags.jobs
    ? JSON.parse(await readFile(flags.jobs, 'utf8'))
    : [{
      name: `${flags.expression ?? 'smile'}-${flags.view ?? 'bust'}`,
      expression: flags.expression,
      view: flags.view,
      hat: flags.hat === 'none' ? null : flags.hat,
      arms: flags.arms,
      size: flags.size === undefined ? undefined : Number(flags.size),
      turn: flags.turn === undefined ? undefined : Number(flags.turn),
      background: flags.background === 'transparent' ? null : flags.background,
    }];
if (!Array.isArray(jobs) || !jobs.length || jobs.some((job) => !job || typeof job.name !== 'string' || !stem.test(job.name))) {
  throw new Error('Jobs must be a nonempty array with lowercase dashed names');
}
if (new Set(jobs.map(({ name }) => name)).size !== jobs.length) throw new Error('Job names must be unique');
const remaining = new Set(jobs.flatMap(({ name, preview }) => mode === 'export'
  ? [`${name}.glb`, ...(preview ? [`${name}-original.png`, `${name}-round-trip.png`] : [])]
  : [`${name}.png`]));

await mkdir(out, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'roly-figure-'));
let origin;
let chrome;
let timer;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const servePath = /^\/(?:scripts\/figure-render\/[\w.-]+|src\/components\/home\/figure\/(?:bust|stage|dims)\.js|node_modules\/three\/(?:build|examples\/jsm)\/(?:[\w-]+\/)*[\w.-]+\.js)$/;

const complete = Promise.withResolvers();
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    if (req.headers.host !== new URL(origin).host) return res.writeHead(403).end();
    if (req.method === 'GET') {
      if (url.pathname === '/jobs') {
        return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ mode, jobs }));
      }
      if (!servePath.test(url.pathname)) return res.writeHead(404).end();
      const data = await readFile(join(root, url.pathname));
      return res.writeHead(200, { 'content-type': types[extname(url.pathname)] }).end(data);
    }
    if (req.method !== 'POST' || req.headers.origin !== origin) return res.writeHead(403).end();
    const chunks = [];
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 25_000_000) throw new Error('Output exceeds 25 MB');
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    if (url.pathname === '/save') {
      const name = url.searchParams.get('name');
      if (!remaining.has(name)) return res.writeHead(400).end();
      await writeFile(join(out, name), bytes);
      remaining.delete(name);
      console.log(`${join(out, name)} (${bytes.length} bytes)`);
      res.end();
    } else if (url.pathname === '/done') {
      res.end();
      if (length) complete.reject(new Error(bytes.toString()));
      else if (remaining.size) complete.reject(new Error(`Missing: ${[...remaining].join(', ')}`));
      else complete.resolve();
    } else {
      res.writeHead(404).end();
    }
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    if (req.method === 'POST') complete.reject(error);
  }
});

const interrupt = (signal) => complete.reject(new Error(`Interrupted by ${signal}`));
process.once('SIGINT', interrupt);
process.once('SIGTERM', interrupt);
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
  const executable = process.env.CHROME ?? (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
  const angle = process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader';
  chrome = spawn(executable, [
    '--headless=new', '--no-first-run', '--disable-background-networking', '--no-default-browser-check',
    angle, '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, `${origin}/scripts/figure-render/index.html`,
  ], { stdio: 'ignore' });
  chrome.once('error', (error) => complete.reject(new Error('Could not start Chrome; set CHROME to its executable', { cause: error })));
  chrome.once('exit', (code) => complete.reject(new Error(`Chrome exited before finishing (${code})`)));
  timer = setTimeout(() => complete.reject(new Error('Figure tool timed out')), 240_000);
  await complete.promise;
} finally {
  clearTimeout(timer);
  if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
    const exited = once(chrome, 'exit');
    chrome.kill();
    await exited;
  }
  server.closeAllConnections();
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  process.removeListener('SIGINT', interrupt);
  process.removeListener('SIGTERM', interrupt);
}
