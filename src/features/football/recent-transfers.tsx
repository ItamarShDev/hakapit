import clsx from "clsx";
import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";

import { useAllTransfers } from "~/features/football/use-football";
import { Avatar, AvatarFallback, AvatarImage } from "~/lib/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "~/lib/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "~/lib/ui/popover";

import type { Doc } from "convex/_generated/dataModel";

function TransferView({
  transfer,
  isOpen,
  onOpenChange,
}: {
  transfer: Doc<"transfers">;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!transfer) return null;

  const isInTransfer = transfer.direction === "IN";

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`פרטי העברה: ${transfer.playerName}`}
          className="relative block cursor-pointer w-full"
        >
          <Avatar className="aspect-square w-full h-auto">
            <AvatarImage
              src={transfer.playerPhoto ?? undefined}
              alt={transfer.playerName}
              loading="lazy"
              className="object-cover"
            />
            <AvatarFallback className="bg-primary text-accent">{transfer.playerName.slice(0, 2)}</AvatarFallback>
          </Avatar>
        </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" className="w-80 p-0" align="center">
        <Card className="shadow-lg text-paragraph" dir="rtl">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-4">
              <Avatar className="w-16 h-16">
                <AvatarImage
                  src={transfer.playerPhoto ?? undefined}
                  alt={transfer.playerName}
                  loading="lazy"
                  className="object-cover"
                />
              </Avatar>
              <div className="flex-1">
                <CardTitle className="text-lg">{transfer.playerName}</CardTitle>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium ${isInTransfer ? "bg-green-500 text-white" : "bg-red-500 text-white"}`}
                  >
                    {isInTransfer ? "IN" : "OUT"}
                  </span>
                  {transfer.action && (
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${transfer.action === "BUY" ? "bg-blue-500 text-white" : "bg-orange-500 text-white"}`}
                    >
                      {transfer.action}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-paragraph">
            {transfer.price && (
              <div className="flex flex-row-reverse items-center justify-between">
                <span className="text-sm font-semibold text-yellow-600 text-left">💰 {transfer.price}</span>
                <span className="text-sm text-muted-foreground text-right">דמי העברה</span>
              </div>
            )}
            <div className="flex flex-row-reverse items-center justify-between">
              <span className="text-sm font-medium text-left">
                {transfer.date ? new Date(transfer.date).toLocaleDateString() : "לא ידוע"}
              </span>
              <span className="text-sm text-muted-foreground text-right">תאריך</span>
            </div>
            <div className="flex flex-row-reverse items-center justify-between">
              <span className="text-sm font-medium text-left">{transfer.teamName}</span>
              <span className="text-sm text-muted-foreground text-right">קבוצה</span>
            </div>
            {transfer.type?.includes("-") && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground italic text-center">
                  {transfer.type.split("-").pop()?.trim()}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}

export function RecentTransfers({ initialTransfers }: { initialTransfers?: Doc<"transfers">[] | null }) {
  const liveTransfers = useAllTransfers();
  const transfers = liveTransfers ?? initialTransfers;
  const [openTransferId, setOpenTransferId] = useState<string | null>(null);

  if (transfers === undefined) {
    return (
      <p className="matchday-empty" role="status">
        טוען העברות…
      </p>
    );
  }

  const sortedTransfers = [...(transfers ?? [])].sort((a, b) => {
    const dateA = a.date ? new Date(a.date).getTime() : 0;
    const dateB = b.date ? new Date(b.date).getTime() : 0;
    return dateB - dateA;
  });

  const renderGroup = (direction: "IN" | "OUT", title: string, colorClass: string) => {
    const group = sortedTransfers.filter((t) => t.direction === direction);
    if (group.length === 0) return null;
    return (
      <div className="flex flex-col gap-2">
        <div className={clsx("text-sm font-semibold mb-1", colorClass)}>{title}</div>
        <ul className="avatar-grid list-none">
          {group.map((transfer) => (
            <li
              key={transfer._id}
              className={clsx(
                "aspect-square w-full h-auto",
                openTransferId && openTransferId !== transfer._id ? "opacity-30" : "",
              )}
            >
              <TransferView
                transfer={transfer}
                isOpen={openTransferId === transfer._id}
                onOpenChange={(open) => setOpenTransferId(open ? transfer._id : null)}
              />
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="matchday-panel-heading">
        <ArrowLeftRight size={21} aria-hidden="true" />
        <h2 data-testid="recent-transfers-title">העברות אחרונות</h2>
      </div>

      {sortedTransfers.length === 0 && <p className="matchday-empty">אין העברות זמינות כרגע.</p>}
      {renderGroup("IN", "העברות פנימה (IN)", "text-emerald-800")}

      {renderGroup("OUT", "העברות חוצה (OUT)", "text-red-800")}
    </div>
  );
}
