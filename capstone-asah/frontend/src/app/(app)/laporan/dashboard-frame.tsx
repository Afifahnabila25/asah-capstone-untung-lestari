"use client";

import { useEffect, useRef, useState } from "react";

const dashboardOrigin = "https://dashboard-ud-untung-lestari.vercel.app";

export function DashboardFrame() {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(900);

  useEffect(() => {
    let nonce: string | null = null;
    let lastToken: string | null = null;

    function syncSession() {
      const target = iframe.current?.contentWindow;
      if (!nonce || !target) return;

      const token = sessionStorage.getItem("ul.token");
      if (token === lastToken) return;

      lastToken = token;
      target.postMessage(
        token
          ? { type: "udul:session", nonce, token }
          : { type: "udul:logout", nonce },
        dashboardOrigin,
      );
    }

    function onMessage(event: MessageEvent) {
      if (
        event.origin !== dashboardOrigin ||
        event.source !== iframe.current?.contentWindow ||
        typeof event.data !== "object" ||
        event.data === null
      ) return;

      if (event.data.type === "udul:ready" && typeof event.data.nonce === "string") {
        nonce = event.data.nonce;
        lastToken = null;
        syncSession();
      }

      if (event.data.type === "udul:resize" && Number.isSafeInteger(event.data.height)) {
        setHeight(Math.max(400, Math.min(12000, event.data.height)));
      }
    }

    window.addEventListener("message", onMessage);
    const timer = window.setInterval(syncSession, 2000);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div style={{ width: "100%", minHeight: 400 }}>
      <iframe
        ref={iframe}
        src={dashboardOrigin}
        title="Dashboard UD Untung Lestari"
        style={{ display: "block", width: "100%", height, border: 0 }}
      />
    </div>
  );
}