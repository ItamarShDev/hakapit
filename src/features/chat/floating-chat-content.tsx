import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import { ArrowUp, MessageCircle, Search, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { ChatErrorNotice } from "~/features/chat/chat-error-notice";
import { getDirectionFromText } from "~/lib/text-direction";
import { Button } from "~/lib/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "~/lib/ui/drawer";
import { Textarea } from "~/lib/ui/textarea";
import { useIsDesktop } from "~/lib/use-is-desktop";

type FloatingChatContentProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const CHAT_PROMPTS = ["מתי המשחק הבא של ליברפול?", "איך ליברפול פתחה את העונה?", "ספר לי על ההיסטוריה של אנפילד"];

export function FloatingChatContent({ open, onOpenChange }: FloatingChatContentProps) {
  const chat = useChat({
    connection: fetchServerSentEvents("/api/chat"),
  });
  const { messages, sendMessage, isLoading, error } = chat;
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [input, setInput] = useState("");
  const inputDir = getDirectionFromText(input);
  const isDesktop = useIsDesktop("(min-width: 768px)");
  const drawerDirection = isDesktop ? "right" : "bottom";

  const activeTool = messages
    .flatMap((m) => m.parts || [])
    .find((p) => p.type === "tool-call" && (p as { state?: string }).state !== "complete");

  const activeToolName = activeTool ? (activeTool as { name?: string }).name : null;

  const getMessageContent = useCallback((message: (typeof messages)[0]) => {
    const parts = message.parts || [];
    return parts
      .filter((part) => part.type === "text")
      .map((part) => (part as { content: string }).content)
      .join("");
  }, []);

  const handleSendMessage = async () => {
    if (!input.trim()) return;
    if (isLoading) return;

    const currentInput = input;
    setInput("");

    try {
      await sendMessage(currentInput);
    } catch (error) {
      console.error("Failed to send message:", error);
      setInput(currentInput);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!open || !isDesktop || isLoading || messages.length === 0) {
      return;
    }
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => window.clearTimeout(id);
  }, [open, isDesktop, isLoading, messages.length]);

  return (
    <Drawer direction={drawerDirection} open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        id="floating-chat-panel"
        dir="rtl"
        className="chat-panel"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const target = isDesktop ? inputRef.current : closeRef.current;
          target?.focus({ preventScroll: true });
        }}
      >
        <DrawerHeader className="chat-panel-header">
          <span className="chat-panel-mark">
            <MessageCircle size={22} aria-hidden="true" />
          </span>
          <div>
            <DrawerTitle data-testid="chat-title" className="chat-panel-title">
              Liver-Chat
            </DrawerTitle>
            <DrawerDescription data-testid="chat-description" className="chat-panel-description">
              שאלות על ליברפול, בכל שפה
            </DrawerDescription>
          </div>
          <DrawerClose asChild>
            <Button ref={closeRef} variant="ghost" size="icon" aria-label="סגור" className="chat-panel-close">
              <X size={21} aria-hidden="true" />
            </Button>
          </DrawerClose>
        </DrawerHeader>
        <div ref={contentRef} data-testid="chat-messages" className="chat-panel-messages" data-vaul-no-drag>
          {messages.length === 0 && (
            <div className="chat-panel-prompts">
              {CHAT_PROMPTS.map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  onClick={() => {
                    setInput(prompt);
                    inputRef.current?.focus();
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
          {messages.map((message) => {
            const content = getMessageContent(message);
            if (!content) return null;
            if (message.role === "user") {
              return (
                <div key={message.id} dir="auto" className="chat-panel-question">
                  {content}
                </div>
              );
            }
            if (message.role !== "assistant") return null;
            return (
              <div key={message.id} dir="auto" className="chat-panel-answer">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{ a: (props) => <a {...props} target="_blank" rel="noreferrer" /> }}
                >
                  {content}
                </ReactMarkdown>
              </div>
            );
          })}
          {isLoading && (
            <div className="chat-panel-status" role="status">
              {activeToolName ? <Search size={16} aria-hidden="true" /> : <span aria-hidden="true" />}
              {activeToolName ? "מחפש באינטרנט…" : "מכין תשובה…"}
            </div>
          )}
        </div>

        {error && <ChatErrorNotice message={error.message} onRetry={chat.reload} />}
        <form
          className="chat-panel-composer"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSendMessage();
          }}
        >
          <Textarea
            data-testid="chat-input"
            ref={inputRef}
            aria-label="הודעה לצ׳אט"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            placeholder="מה תרצה לשאול?"
            dir={inputDir}
            className="chat-panel-input"
            disabled={isLoading}
            rows={2}
          />
          <Button
            data-testid="chat-send-button"
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading}
            aria-label="שלח הודעה"
            className="chat-panel-send"
          >
            <ArrowUp size={21} aria-hidden="true" />
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
