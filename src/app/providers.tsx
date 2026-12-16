"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const parentOrigin = "https://fe-capstone-three.vercel.app";
type Session = { token: string | null; clear: () => void };
const SessionContext = createContext<Session>({token:null,clear:()=>{}});
export const useDashboardSession = () => useContext(SessionContext);

export function Providers({children}:{children:React.ReactNode}) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 15000, gcTime: 120000, retry: 1, refetchOnWindowFocus: true } },
  }));
  const [token,setToken] = useState<string|null>(null);
  const clear = useCallback(() => {
    setToken(null);
    client.clear();
  },[client]);
  useEffect(() => {
    if (window.parent === window) return;
    const nonce = crypto.randomUUID();
    function receive(event: MessageEvent) {
      if (event.origin !== parentOrigin || event.source !== window.parent ||
          !event.data || event.data.nonce !== nonce) return;
      if (event.data.type === "udul:logout") { clear(); return; }
      if (event.data.type !== "udul:session" || typeof event.data.token !== "string" ||
          !event.data.token || event.data.token.length > 8192 || /\s/.test(event.data.token)) return;
      client.clear();
      setToken(event.data.token);
    }
    window.addEventListener("message",receive);
    window.parent.postMessage({type:"udul:ready",nonce},parentOrigin);
    return () => window.removeEventListener("message",receive);
  },[client,clear]);
  useEffect(() => {
    if (window.parent === window) return;
    const observer = new ResizeObserver(() => {
      const height = Math.ceil(document.body.getBoundingClientRect().height);
      window.parent.postMessage({type:"udul:resize",height},parentOrigin);
    });
    observer.observe(document.body);
    return () => observer.disconnect();
  },[]);
  return <QueryClientProvider client={client}><SessionContext.Provider value={{token,clear}}>{children}</SessionContext.Provider></QueryClientProvider>;
}
