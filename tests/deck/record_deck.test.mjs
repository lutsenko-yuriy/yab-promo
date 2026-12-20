import assert from 'node:assert/strict';
import {mkdtemp, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {parseSlides, recordingRoot, recordSlide, selectStepFrames, withRecordingDirectory} from '../../tools/record_deck.mjs';

test('validates slide and fragment counts before capture', () => {
  assert.deepEqual(parseSlides(['toc:0', 'purpose:2']), [['toc', 0], ['purpose', 2]]);
  for (const args of [[], ['../toc:1'], ['toc:-1'], ['toc:1.2'], ['toc:0', 'toc:2']]) {
    assert.throws(() => parseSlides(args), /slide-id/);
  }
  assert.equal(recordingRoot('/repo', {}), '/repo/.recordings');
  assert.equal(recordingRoot('/repo', {CLAUDE_JOB_DIR: '/job'}), '/job/tmp/recordings');
});

test('records entry and only the requested fragments', async () => {
  const calls = [];
  await recordSlide({
    prepare: async () => ({hasPrevious: true, fragments: 2}),
    capture: async (id, step, advance) => calls.push([id, step, advance]),
  }, 'purpose', 2);
  assert.deepEqual(calls, [
    ['purpose', 0, true], ['purpose', 1, true], ['purpose', 2, true],
  ]);
});

test('captures an opening baseline and rejects overflow', async () => {
  const driver = {
    prepare: async () => ({hasPrevious: false, fragments: 0}),
    capture: async (id, step, advance) => assert.equal(advance, false),
  };
  await recordSlide(driver, 'toc', 0);
  await assert.rejects(recordSlide(driver, 'toc', 1), /0 fragment/);
});

test('keeps final outputs and cleans temporary data on success and failure', async () => {
  const base = await mkdtemp(join(tmpdir(), 'record-deck-test-'));
  try {
    const output = await withRecordingDirectory(base, async (scratch, destination) => {
      await writeFile(join(scratch, 'frame.jpg'), '');
      await writeFile(join(destination, 'deck.mp4'), '');
    });
    assert.deepEqual(await readdir(output), ['deck.mp4']);
    await assert.rejects(withRecordingDirectory(base, async (scratch) => {
      await writeFile(join(scratch, 'frame.jpg'), '');
      throw new Error('encode failed');
    }), /encode failed/);
    assert.deepEqual(await readdir(base), [output.split('/').at(-1)]);
  } finally {
    await rm(base, {recursive: true, force: true});
  }
});

test('keeps settled baselines and drops jumps between requested windows', () => {
  const frames = [0, 1, 2, 2.5, 3, 4, 5, 5.5, 6].map((time) => ({time, data: time}));
  assert.deepEqual(selectStepFrames(frames, [{start: 2}, {start: 5}])
    .map(({time, data}) => [Number(time.toFixed(2)), data]),
  [[0, 2], [0.5, 2.5], [0.9, 5], [1.4, 5.5]]);
});
