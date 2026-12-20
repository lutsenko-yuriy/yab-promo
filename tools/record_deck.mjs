import {execFileSync, spawn} from 'node:child_process';
import {access, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {constants} from 'node:fs';
import {once} from 'node:events';
import {delimiter, join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const stepSeconds = 0.9;

export function parseSlides(args) {
  const slides = new Map();
  for (const arg of args) {
    const match = /^([a-z0-9][a-z0-9_-]*):(\d+)$/.exec(arg);
    if (!match || !Number.isSafeInteger(Number(match[2])) || slides.has(match[1])) break;
    slides.set(match[1], Number(match[2]));
  }
  if (!args.length || slides.size !== args.length) {
    throw new Error('Usage: node tools/record_deck.mjs <slide-id:fragment-count> [...] (unique IDs)');
  }
  return [...slides];
}

export function recordingRoot(repo, env) {
  return env.CLAUDE_JOB_DIR ? resolve(env.CLAUDE_JOB_DIR, 'tmp', 'recordings') :
    join(repo, '.recordings');
}

export async function recordSlide(driver, id, count) {
  const {hasPrevious, fragments} = await driver.prepare(id);
  if (count > fragments) throw new Error(`${id} has only ${fragments} fragment step(s)`);
  await driver.capture(id, 0, hasPrevious);
  for (let step = 1; step <= count; step++) await driver.capture(id, step, true);
}

async function executable(name, paths) {
  for (const path of paths.filter(Boolean)) {
    try {
      await access(path, constants.X_OK);
      return path;
    } catch {
      // Continue through the configured locations.
    }
  }
  throw new Error(`Missing ${name}`);
}

async function connect(profile, chrome) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (chrome.exitCode !== null || chrome.signalCode !== null) {
      throw new Error('Chrome exited before CDP was ready');
    }
    const portFile = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    if (portFile) {
      const port = portFile.split('\n')[0];
      const response = await fetch(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(2000),
      });
      const page = (await response.json()).find((target) => target.type === 'page');
      if (page) return new WebSocket(page.webSocketDebuggerUrl);
    }
    await delay(100);
  }
  throw new Error('Timed out waiting for Chrome CDP');
}

async function debuggerSession(socket, onFrame) {
  await once(socket, 'open', {signal: AbortSignal.timeout(5000)});
  let id = 0;
  const pending = new Map();
  function send(method, params = {}) {
    const requestId = ++id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error(`Chrome timed out for ${method}`));
      }, 5000);
      pending.set(requestId, (error, result) => {
        clearTimeout(timer);
        pending.delete(requestId);
        if (error) reject(new Error(`${method}: ${error.message}`));
        else resolve(result);
      });
      try {
        socket.send(JSON.stringify({id: requestId, method, params}));
      } catch (error) {
        pending.get(requestId)(error);
      }
    });
  }
  socket.addEventListener('close', () => {
    for (const finish of pending.values()) finish(new Error('Chrome CDP closed'));
  });
  socket.addEventListener('message', ({data}) => {
    const message = JSON.parse(data);
    pending.get(message.id)?.(message.error, message.result);
    if (message.method === 'Page.screencastFrame') {
      onFrame(message.params);
      send('Page.screencastFrameAck', {sessionId: message.params.sessionId})
        .catch((error) => console.error(error.message));
    }
  });
  return send;
}

async function evaluate(send, expression) {
  const response = await send('Runtime.evaluate', {expression, returnByValue: true});
  if (response.exceptionDetails) {
    throw new Error(response.exceptionDetails.exception?.description ?? 'Deck evaluation failed');
  }
  return response.result.value;
}

function prepareSlide(id) {
  const slides = Reveal.getSlides();
  const index = slides.findIndex((slide) => slide.id === id);
  if (index < 0) throw new Error('Unknown slide: ' + id);
  const fragments = (slide) => new Set([...slide.querySelectorAll('.fragment')]
    .map((fragment) => fragment.dataset.fragmentIndex)).size;
  const previous = slides[index - 1];
  Reveal.slide(previous ? index - 1 : index, 0, previous ? fragments(previous) - 1 : -1);
  return {hasPrevious: Boolean(previous), fragments: fragments(slides[index])};
}

async function captureDeck(send, slides, deckUrl, frames) {
  await send('Page.enable');
  await send('Emulation.setEmulatedMedia', {
    features: [{name: 'prefers-reduced-motion', value: 'no-preference'}],
  });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
  });
  const navigation = await send('Page.navigate', {url: deckUrl});
  if (navigation.errorText) throw new Error(navigation.errorText);
  let ready = false;
  for (let attempt = 0; attempt < 50 && !ready; attempt++) {
    ready = await evaluate(send, 'Boolean(window.Reveal?.isReady?.())');
    if (!ready) await delay(100);
  }
  if (!ready) throw new Error('The deck did not initialize');
  await send('Page.startScreencast', {format: 'jpeg', quality: 80, everyNthFrame: 1});
  const steps = [];
  const driver = {
    async prepare(id) {
      const state = await evaluate(send, `(${prepareSlide})(${JSON.stringify(id)})`);
      await delay(900);
      return state;
    },
    async capture(id, step, advance) {
      if (!frames.length) throw new Error('Chrome did not emit any frames');
      const start = Date.now() / 1000;
      if (advance) {
        const key = {key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39};
        await send('Input.dispatchKeyEvent', {...key, type: 'keyDown'});
        await send('Input.dispatchKeyEvent', {...key, type: 'keyUp'});
      }
      await delay(stepSeconds * 1000);
      const state = await evaluate(send, `(() => {
        const slide = Reveal.getCurrentSlide();
        return {
          id: slide.id,
          fragment: Reveal.getIndices().f ?? -1,
          unmatched: Array.from(slide.querySelectorAll('[data-auto-animate-target^="unmatched"]'),
            node => ({tag: node.tagName.toLowerCase(), text: node.textContent.trim()})),
        };
      })()`);
      if (state.id !== id || state.fragment !== step - 1) {
        throw new Error(`Unexpected deck position at ${id} step ${step}: ${JSON.stringify(state)}`);
      }
      console.log(JSON.stringify({id, step, unmatched: state.unmatched}));
      steps.push({id, step, start});
    },
  };
  for (const [id, count] of slides) await recordSlide(driver, id, count);
  await send('Page.stopScreencast');
  return steps;
}

export function selectStepFrames(frames, steps) {
  let index = 0;
  return steps.flatMap(({start}, stepIndex) => {
    while (frames[index + 1]?.time <= start) index++;
    const offset = stepIndex * stepSeconds;
    const selected = [{...frames[index], time: offset}];
    while (frames[index + 1]?.time < start + stepSeconds) {
      const frame = frames[++index];
      selected.push({...frame, time: offset + frame.time - start});
    }
    return selected;
  });
}

async function encode(ffmpeg, scratch, output, capturedFrames, steps) {
  const frames = selectStepFrames(capturedFrames, steps);
  const manifest = [];
  for (const [index, frame] of frames.entries()) {
    const name = `frame-${index}.jpg`;
    const next = frames[index + 1]?.time ?? steps.length * stepSeconds;
    await writeFile(join(scratch, name), Buffer.from(frame.data, 'base64'));
    manifest.push(`file '${name}'\nduration ${Math.max(0.001, next - frame.time).toFixed(6)}`);
  }
  manifest.push(`file 'frame-${frames.length - 1}.jpg'`);
  await writeFile(join(scratch, 'frames.txt'), manifest.join('\n') + '\n');
  const run = (args) => execFileSync(ffmpeg, ['-nostdin', '-loglevel', 'error', ...args], {
    cwd: scratch, stdio: 'inherit',
  });
  const video = join(output, 'deck.mp4');
  run(['-f', 'concat', '-i', 'frames.txt', '-vf', 'fps=30,format=yuv420p',
    '-c:v', 'libx264', '-crf', '28', '-movflags', '+faststart',
    '-t', (steps.length * stepSeconds).toFixed(3), video]);
  for (const [index, {id, step}] of steps.entries()) {
    run(['-ss', (index * stepSeconds).toFixed(3), '-i', video,
      '-t', String(stepSeconds),
      '-vf', 'fps=10,scale=426:-2,tile=3x3', '-frames:v', '1', '-update', '1',
      join(output, `${id}-${step}.png`)]);
  }
}

export async function withRecordingDirectory(base, record) {
  await mkdir(base, {recursive: true});
  const output = await mkdtemp(join(base, 'deck-'));
  const scratch = join(output, 'scratch');
  try {
    await mkdir(scratch);
    await record(scratch, output);
    return output;
  } catch (error) {
    await rm(output, {recursive: true, force: true});
    throw error;
  } finally {
    await rm(scratch, {recursive: true, force: true});
  }
}

async function main(args) {
  const slides = parseSlides(args);
  if (typeof WebSocket !== 'function') throw new Error('Missing Node built-in WebSocket');
  const paths = (process.env.PATH ?? '').split(delimiter).filter(Boolean);
  const [chromePath, ffmpeg] = await Promise.all([
    executable('system Chrome (set CHROME_PATH)', [
      process.env.CHROME_PATH,
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      ...paths.map((path) => join(path, 'google-chrome')),
    ]),
    executable('ffmpeg', paths.map((path) => join(path, 'ffmpeg'))),
  ]);
  const output = await withRecordingDirectory(recordingRoot(root, process.env),
    async (scratch, destination) => {
      const page = execFileSync('python3', ['-c',
        'from tools.build_deck import render; print(render(), end="")'],
      {cwd: root, encoding: 'utf8'});
      const deckDir = join(scratch, 'deck');
      await mkdir(deckDir);
      const assets = await readdir(join(root, 'deck'), {withFileTypes: true});
      for (const asset of assets) {
        if (asset.name === 'index.html' || asset.name === 'src') continue;
        await symlink(join(root, 'deck', asset.name), join(deckDir, asset.name));
      }
      const pagePath = join(deckDir, 'index.html');
      await writeFile(pagePath, page);
      const deckUrl = pathToFileURL(pagePath);
      deckUrl.searchParams.set('lang', 'en');
      const profile = join(scratch, 'profile');
      const chrome = spawn(chromePath, ['--headless', '--remote-debugging-port=0',
        '--remote-debugging-address=127.0.0.1', '--no-first-run',
        `--user-data-dir=${profile}`, 'about:blank'], {stdio: 'ignore'});
      const exited = once(chrome, 'exit');
      exited.catch(() => {});
      let socket;
      const frames = [];
      let steps;
      try {
        socket = await Promise.race([
          connect(profile, chrome),
          exited.then(() => { throw new Error('Chrome exited before CDP was ready'); }),
        ]);
        const send = await debuggerSession(socket, (frame) => {
          frames.push({time: frame.metadata.timestamp, data: frame.data});
        });
        steps = await captureDeck(send, slides, deckUrl.href, frames);
      } finally {
        socket?.close();
        if (chrome.pid && chrome.exitCode === null && chrome.signalCode === null) {
          chrome.kill('SIGKILL');
          await exited;
        }
      }
      await encode(ffmpeg, scratch, destination, frames, steps);
    });
  console.log(`Recording: ${join(output, 'deck.mp4')}`);
  console.log(`Frame strips: ${output}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
