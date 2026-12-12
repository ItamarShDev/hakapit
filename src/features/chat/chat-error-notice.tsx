import { Button } from "~/lib/ui/button";

export function ChatErrorNotice({ message, onRetry }: { message: string; onRetry: () => Promise<unknown> }) {
  return (
    <div className="chat-panel-error" dir="rtl" role="alert">
      <span>{`שגיאה: ${message || "הבקשה נכשלה"}`}</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          void onRetry().catch((error: unknown) => {
            console.error("Failed to retry message:", error);
          });
        }}
      >
        נסה שוב
      </Button>
    </div>
  );
}
