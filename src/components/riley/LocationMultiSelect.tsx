import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { FLORIDA_RILEY_LOCATIONS } from "@/lib/rileyAlertFlorida";

type LocationMultiSelectProps = {
  selected: string[];
  onChange: (next: string[]) => void;
  error?: string;
};

const LocationMultiSelect = ({ selected, onChange, error }: LocationMultiSelectProps) => {
  const [open, setOpen] = useState(false);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggle = (location: string) => {
    if (selectedSet.has(location)) {
      onChange(selected.filter((item) => item !== location));
      return;
    }
    onChange([...selected, location]);
  };

  return (
    <div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={Boolean(error)}
            className={cn(
              "form-input h-auto min-h-[48px] w-full min-w-0 justify-between whitespace-normal font-normal hover:bg-background",
              error && "border-destructive/60",
            )}
          >
            <span className={cn("truncate text-left", selected.length === 0 && "text-muted-foreground")}>
              {selected.length === 0
                ? "Search and select one or more locations"
                : `${selected.length} location${selected.length === 1 ? "" : "s"} selected`}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[70] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] p-0"
          align="start"
          side="bottom"
          avoidCollisions={false}
          collisionPadding={12}
        >
          <Command>
            <CommandInput placeholder="Search Florida offices..." />
            <CommandList>
              <CommandEmpty>No matching office.</CommandEmpty>
              <CommandGroup>
                {FLORIDA_RILEY_LOCATIONS.map((location) => {
                  const isSelected = selectedSet.has(location);
                  return (
                    <CommandItem
                      key={location}
                      value={location}
                      onSelect={() => toggle(location)}
                      className="items-start gap-2 data-[selected=true]:bg-primary/10 data-[selected=true]:text-foreground"
                    >
                      <Check className={cn("mt-0.5 h-4 w-4 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
                      <span>{location}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {selected.map((location) => (
            <span
              key={location}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
            >
              <span className="truncate">{location}</span>
              <button
                type="button"
                className="rounded-full p-0.5 hover:bg-primary/15"
                aria-label={`Remove ${location}`}
                onClick={() => onChange(selected.filter((item) => item !== location))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default LocationMultiSelect;
