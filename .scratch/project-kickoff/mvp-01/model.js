import { env, pipeline } from '@huggingface/transformers';

const wasmPath = '../node_modules/onnxruntime-web/dist/';
let generator;

async function loadModel() {
  if (generator) return generator;
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = new URL('../models/', self.location.href).href;
  env.useBrowserCache = false;
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = new URL(wasmPath, self.location.href).href;
  generator = await pipeline('text-generation', 'qwen-thai-probe', {
    local_files_only: true,
    device: 'wasm',
    dtype: 'q4',
    progress_callback: ({ status, file, progress }) => {
      if (status === 'progress' && Number.isFinite(progress)) {
        postMessage({ status: 'progress', message: `${file} · ${Math.round(progress)}%` });
      }
    },
  });
  return generator;
}

self.addEventListener('message', async ({ data }) => {
  const started = performance.now();
  try {
    const model = await loadModel();
    const messages = data.type === 'install'
      ? [{ role: 'user', content: 'Reply with OK.' }]
      : [{ role: 'user', content: `เขียนสรุปสัปดาห์เป็นภาษาไทยแบบสั้นจากข้อมูลต่อไปนี้ ระบุหมวดที่ไม่มีข้อมูล ใช้ตัวเลขตามต้นฉบับและอย่าเพิ่มเหตุการณ์\n${data.facts}` }];
    const [result] = await model(messages, {
      max_new_tokens: data.type === 'install' ? 4 : 96,
      do_sample: false,
      return_full_text: false,
    });
    const text = result.generated_text.at(-1).content.trim();
    if (!text) throw new Error('โมเดลส่งคำตอบว่าง');
    postMessage({ status: 'complete', type: data.type, text, elapsed: performance.now() - started });
  } catch (error) {
    postMessage({ status: 'error', message: error instanceof Error ? error.message : String(error) });
  }
});
