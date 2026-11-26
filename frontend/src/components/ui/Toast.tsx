import * as RadixToast from "@radix-ui/react-toast";
import { Check, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import styles from "./Toast.module.css";

interface Message {
  id: number;
  text: string;
  tone: "ok" | "error";
}

interface ToastApi {
  show: (text: string) => void;
  error: (text: string) => void;
}

const ToastContext = createContext<ToastApi>({ show: () => {}, error: () => {} });
export const useToast = () => useContext(ToastContext);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const add = useCallback((text: string, tone: Message["tone"]) => {
    setMessages((current) => [...current, { id: nextId++, text, tone }]);
  }, []);
  const api = useMemo<ToastApi>(() => ({ show: (t) => add(t, "ok"), error: (t) => add(t, "error") }), [add]);

  return (
    <ToastContext.Provider value={api}>
      <RadixToast.Provider swipeDirection="right" duration={3500}>
        {children}
        {messages.map((m) => (
          <RadixToast.Root
            key={m.id}
            className={styles.toast}
            data-tone={m.tone}
            data-testid="toast"
            duration={m.tone === "error" ? 6000 : 3500}
            onOpenChange={(open) => !open && setMessages((c) => c.filter((x) => x.id !== m.id))}
          >
            {m.tone === "ok" ? <Check size={16} aria-hidden /> : <TriangleAlert size={16} aria-hidden />}
            <RadixToast.Description>{m.text}</RadixToast.Description>
            <RadixToast.Close className={styles.close} aria-label="Dismiss">
              <X size={14} aria-hidden />
            </RadixToast.Close>
          </RadixToast.Root>
        ))}
        <RadixToast.Viewport className={styles.viewport} label="Notifications" />
      </RadixToast.Provider>
    </ToastContext.Provider>
  );
}
