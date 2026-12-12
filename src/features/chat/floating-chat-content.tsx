import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import { ArrowUp, ArrowUpLeft, Maximize2, Minimize2, Search, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { ChatErrorNotice } from "~/features/chat/chat-error-notice";
import { getDirectionFromText } from "~/lib/text-direction";
import { Button } from "~/lib/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "~/lib/ui/drawer";
import { Textarea } from "~/lib/ui/textarea";

type FloatingChatContentProps = {
  open: boolean;
  isDesktop: boolean;
  onOpenChange: (open: boolean) => void;
  restoreFocus: () => void;
};

const CHAT_PROMPTS = ["מתי המשחק הבא של ליברפול?", "איך ליברפול פתחה את העונה?", "ספר לי על ההיסטוריה של אנפילד"];

export function FloatingChatContent({ open, isDesktop, onOpenChange, restoreFocus }: FloatingChatContentProps) {
  const chat = useChat({
    connection: fetchServerSentEvents("/api/chat"),
  });
  const { messages, sendMessage, isLoading, error } = chat;
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [input, setInput] = useState("");
  const inputDir = getDirectionFromText(input);
  const [expanded, setExpanded] = useState(false);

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

  const handleSendMessage = async (suggestion?: string) => {
    const question = suggestion ?? input;
    if (!question.trim() || isLoading) return;
    if (!suggestion) setInput("");
    setExpanded(true);
    if (suggestion) {
      const target = isDesktop ? inputRef.current : closeRef.current;
      target?.focus({ preventScroll: true });
    }

    try {
      await sendMessage(question);
    } catch (error) {
      console.error("Failed to send message:", error);
      setInput((draft) => draft || question);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void handleSendMessage();
    }
  };

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [messages, open, isDesktop]);

  useEffect(() => {
    if (open && isDesktop) inputRef.current?.focus({ preventScroll: true });
  }, [open, isDesktop]);

  const Title = isDesktop ? "h2" : DrawerTitle;
  const Description = isDesktop ? "p" : DrawerDescription;
  const panel = (
    <>
      <DrawerHeader className="chat-panel-header">
        <div>
          <Title data-testid="chat-title" className="chat-panel-title">
            Liver-Chat
          </Title>
          <Description data-testid="chat-description" className="chat-panel-description">
            שאלות על ליברפול, בכל שפה
          </Description>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={expanded ? "הקטן צ׳אט" : "הגדל צ׳אט"}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}
        </Button>
        <Button ref={closeRef} variant="ghost" size="icon" aria-label="סגור" onClick={() => onOpenChange(false)}>
          <X size={21} aria-hidden="true" />
        </Button>
      </DrawerHeader>
      <div ref={contentRef} data-testid="chat-messages" className="chat-panel-messages" data-vaul-no-drag>
        {messages.length === 0 && (
          <div className="chat-panel-prompts">
            {CHAT_PROMPTS.map((prompt) => (
              <button type="button" key={prompt} disabled={isLoading} onClick={() => void handleSendMessage(prompt)}>
                {prompt}
                <ArrowUpLeft size={17} aria-hidden="true" />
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
          rows={1}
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
    </>
  );

  if (isDesktop) {
    return open ? (
      <dialog
        open
        aria-label="Liver-Chat"
        dir="rtl"
        id="floating-chat-panel"
        className="chat-panel chat-panel-desktop"
        data-expanded={expanded}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing) onOpenChange(false);
        }}
      >
        {panel}
      </dialog>
    ) : null;
  }

  return (
    <Drawer direction="bottom" open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        id="floating-chat-panel"
        dir="rtl"
        className="chat-panel"
        data-expanded={expanded}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          closeRef.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        {panel}
      </DrawerContent>
    </Drawer>
  );
}
