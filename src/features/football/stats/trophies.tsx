import { Trophy } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "~/lib/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/lib/ui/tooltip";

export function Trophies() {
  const trophies = [
    { tournamentId: 42, name: "Champions League", won: 6 },
    { tournamentId: 47, name: "English league titles", won: 20 },
    { tournamentId: 132, name: "FA Cup", won: 8 },
    { tournamentId: 133, name: "EFL Cup", won: 10 },
    { tournamentId: 73, name: "Europa League", won: 3 },
    { tournamentId: 74, name: "UEFA Super Cup", won: 4 },
    { tournamentId: 247, name: "Community Shield", won: 16 },
    { tournamentId: 48, name: "Championship", won: 4 },
  ];
  return (
    <div data-testid="trophies-section" className="avatar-grid">
      {trophies.map(({ tournamentId, name, won }) => (
        <div key={tournamentId}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger aria-label={`${name}: ${won}`}>
                <Avatar className="aspect-square w-full h-auto" data-testid={`trophy-${tournamentId}`}>
                  <AvatarImage
                    alt=""
                    src={`https://images.fotmob.com/image_resources/logo/leaguelogo/dark/${tournamentId}.png`}
                    loading="lazy"
                    decoding="async"
                    className="object-contain"
                    sizes="64px"
                  />
                  <AvatarFallback>
                    <Trophy size={17} color="#ffe5c6" />
                  </AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="rounded-xl bg-primary border-primary text-accent">
                <div>{name}</div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <div className="trophy-count" aria-hidden="true">
            {won}
          </div>
        </div>
      ))}
    </div>
  );
}
