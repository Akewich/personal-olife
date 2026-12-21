import { createWriteStream } from 'node:fs';
import { mkdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const model = 'onnx-community/Qwen2.5-0.5B-Instruct';
const revision = '22942cb7d7ba4cc81bb4673549ca4d4614469b5e';
const files = ['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_q4.onnx'];
const folder = new URL('./models/qwen-thai-probe/', import.meta.url);

const sizes = await Promise.all(files.map(async (file) => {
  const target = fileURLToPath(new URL(file, folder));
  const existing = await stat(target).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (existing?.size) return existing.size;

  const response = await fetch(`https://huggingface.co/${model}/resolve/${revision}/${file}`);
  if (!response.ok || !response.body) throw new Error(`${file}: HTTP ${response.status}`);
  await mkdir(dirname(target), { recursive: true });
  const partial = `${target}.part`;
  try {
    await pipeline(Readable.fromWeb(response.body), createWriteStream(partial));
    await rename(partial, target);
  } catch (error) {
    await unlink(partial).catch(() => {});
    throw error;
  }
  const { size } = await stat(target);
  console.log(`${file}: ${size.toLocaleString('en')} bytes`);
  return size;
}));

await writeFile(new URL('./model-install.json', import.meta.url), JSON.stringify({ model, revision, bytes: sizes.reduce((a, b) => a + b, 0) }, null, 2));
