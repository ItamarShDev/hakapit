import { MessageCircle } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import { usePlayer } from "~/layouts/player/provider";
import { Button } from "~/lib/ui/button";
import { useIsDesktop } from "~/lib/use-is-desktop";

type ChatComponent = typeof import("./floating-chat-content").FloatingChatContent;

export function FloatingChat() {
  const [Chat, setChat] = useState<ChatComponent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const loadPromiseRef = useRef<Promise<ChatComponent> | null>(null);
  const player = usePlayer();
  const isDesktop = useIsDesktop();

  const loadChat = useCallback(() => {
    if (Chat) return Promise.resolve(Chat);
    if (loadPromiseRef.current) return loadPromiseRef.current;

    setIsLoading(true);
    setLoadError(null);
    const promise = import("./floating-chat-content")
      .then(({ FloatingChatContent }) => FloatingChatContent)
      .then((component) => {
        setChat(() => component);
        return component;
      })
      .catch((error: unknown) => {
        const normalizedError = error instanceof Error ? error : new Error("Chat failed to load");
        setLoadError(normalizedError);
        throw normalizedError;
      })
      .finally(() => {
        setIsLoading(false);
        loadPromiseRef.current = null;
      });
    loadPromiseRef.current = promise;
    return promise;
  }, [Chat]);

  const restoreFocus = () => {
    triggerRef.current?.focus({ preventScroll: true });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen && isDesktop) restoreFocus();
  };

  const handleOpen = () => {
    if (open) {
      handleOpenChange(false);
      return;
    }

    setOpen(true);
    void loadChat().catch(() => undefined);
  };

  const handleRetry = () => {
    void loadChat()
      .then(() => setOpen(true))
      .catch(() => undefined);
  };

  return (
    <div
      data-testid="floating-chat"
      className="matchday-chat-dock"
      style={{ "--chat-offset": `${player?.playerHeight ?? 0}px` } as React.CSSProperties}
    >
      <Button
        ref={triggerRef}
        data-testid="chat-trigger-button"
        size="lg"
        aria-expanded={open}
        aria-controls="floating-chat-panel"
        aria-haspopup="dialog"
        onPointerEnter={() => void loadChat().catch(() => undefined)}
        onFocus={() => void loadChat().catch(() => undefined)}
        onClick={handleOpen}
        className="matchday-chat-trigger"
      >
        <MessageCircle aria-hidden="true" size={18} />
        שאל אותי על ליברפול
      </Button>

      {open && !Chat && isLoading && (
        <div role="status" aria-live="polite" className="matchday-chat-feedback">
          טוען את הצ׳אט…
        </div>
      )}
      {open && !Chat && !isLoading && loadError && (
        <div role="alert" className="matchday-chat-feedback">
          <span>טעינת הצ׳אט נכשלה.</span>
          <Button type="button" size="sm" onClick={handleRetry}>
            נסה שוב
          </Button>
        </div>
      )}

      {Chat && <Chat open={open} isDesktop={isDesktop} onOpenChange={handleOpenChange} restoreFocus={restoreFocus} />}
    </div>
  );
}
