"use client";

import { useEffect } from "react";

const CHUNK_RELOAD_KEY = "dh_chunk_reload_once";

function isChunkError(error: unknown) {
  const message =
    typeof error === "string"
      ? error
      : typeof error === "object" && error && "message" in error
        ? String((error as { message?: unknown }).message ?? "")
        : "";

  return message.includes("ChunkLoadError") || message.includes("Loading chunk") || message.includes("Failed to fetch dynamically imported module");
}

export function ChunkReloadGuard() {
  useEffect(() => {
    const maybeReload = (error: unknown) => {
      if (!isChunkError(error)) return;

      const alreadyReloaded = sessionStorage.getItem(CHUNK_RELOAD_KEY) === "1";
      if (alreadyReloaded) return;

      sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
      window.location.reload();
    };

    const onError = (event: ErrorEvent) => maybeReload(event.error ?? event.message);
    const onUnhandledRejection = (event: PromiseRejectionEvent) => maybeReload(event.reason);

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
}
