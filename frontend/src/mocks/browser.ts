import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);

let started: Promise<unknown> | null = null;

/** Idempoten: StrictMode memanggil efek dua kali, worker hanya boleh dinyalakan sekali. */
export function startWorker() {
  started ??= worker.start({ onUnhandledRequest: "bypass", quiet: true });
  return started;
}
