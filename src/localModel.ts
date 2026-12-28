import { Wllama } from "@wllama/wllama";
import wasm from "@wllama/wllama/esm/wasm/wllama.wasm?url";

import { instruction, prompt } from "./designAI";
const model =
  "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf";
async function gpuAvailable() {
  try {
    const gpu = (
      navigator as Navigator & {
        gpu?: {
          requestAdapter(): Promise<{
            info?: { isFallbackAdapter?: boolean };
          } | null>;
        };
      }
    ).gpu;
    const a = await gpu?.requestAdapter();
    return !!a && !a.info?.isFallbackAdapter;
  } catch {
    return false;
  }
}
let current: Wllama | undefined;
export async function release() {
  const engine = current;
  current = undefined;
  await engine?.exit().catch(() => {});
}
async function start(
  progress: (n: number) => void,
  signal: AbortSignal,
  gpu: boolean,
) {
  const engine = new Wllama(
    { default: wasm },
    { suppressNativeLog: true, allowOffline: true },
  );
  try {
    await engine.loadModelFromUrl(model, {
      n_ctx: 2048,
      n_batch: 256,
      n_gpu_layers: gpu ? 99 : 0,
      n_threads: 1,
      warmup: false,
      signal,
      progressCallback: ({ loaded, total }) =>
        progress(
          Math.min(100, Math.floor((100 * loaded) / (total || 491400032))),
        ),
    });
    signal.throwIfAborted();
    return engine;
  } catch (e) {
    await engine.exit().catch(() => {});
    throw e;
  }
}
export async function runLocal(
  input: ReturnType<typeof prompt>,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  if (!current) {
    const gpu = await gpuAvailable();
    try {
      current = await start(progress, signal, gpu);
    } catch (err) {
      if (!gpu || signal.aborted) throw err;
      current = await start(progress, signal, false);
    }
  }
  signal.throwIfAborted();
  progress(101);
  const result = await current.createChatCompletion({
    messages: [
      { role: "system", content: instruction },
      { role: "user", content: input.text },
    ],
    temperature: 0,
    cache_prompt: true,
    abortSignal: signal,
    max_tokens: 150,
    response_format: {
      type: "json_schema",
      json_schema: { name: "edits", schema: input.schema },
    },
  });
  return result.choices[0].message.content || "{}";
}
