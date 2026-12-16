"use client";

import { useEffect, useRef, useState } from "react";

// Ganti dengan origin deployment dashboard yang sudah disetujui.
const dashboardOrigin = "https://DASHBOARD_ORIGIN";

export function DashboardFrame() {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(900);
  useEffect(() => {
    let nonce: string | null = null;
    let lastToken: string | null = null;
    function synchronize() {
      if (!nonce || !iframe.current?.contentWindow) return;
      const token = sessionStorage.getItem("ul.token");
      if (token === lastToken) return;
      lastToken = token;
      iframe.current.contentWindow.postMessage(
        token ? { type: "udul:session", nonce, token } : { type: "udul:logout", nonce },
        dashboardOrigin,
      );
    }
    function onMessage(event: MessageEvent) {
      if (event.origin !== dashboardOrigin || event.source !== iframe.current?.contentWindow ||
          typeof event.data !== "object" || event.data === null) return;
      if (event.data.type === "udul:ready" && typeof event.data.nonce === "string" && event.data.nonce.length <= 128) {
        nonce = event.data.nonce;
        lastToken = null;
        synchronize();
      }
      if (event.data.type === "udul:resize" && Number.isSafeInteger(event.data.height)) {
        setHeight(Math.max(400, Math.min(12000, event.data.height)));
      }
    }
    window.addEventListener("message", onMessage);
    const timer = window.setInterval(synchronize, 2000);
    return () => { window.removeEventListener("message", onMessage); window.clearInterval(timer); };
  }, []);
  return <iframe ref={iframe} src={dashboardOrigin} title="Dashboard UD Untung Lestari"
    style={{width:"100%",height,border:0}} />;
}
