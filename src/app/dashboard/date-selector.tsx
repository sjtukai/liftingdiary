"use client";

import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const formatDate = (date: Date) => format(date, "do MMM yyyy");
const toParam = (date: Date) => format(date, "yyyy-MM-dd");

export function DateSelector({ selected }: { selected: Date | undefined }) {
  const router = useRouter();

  return (
    <Popover>
      <PopoverTrigger
        render={(props) => (
          <Button
            {...props}
            variant="outline"
            size="lg"
            className={cn(
              "w-full justify-start gap-2 font-normal",
              !selected && "text-muted-foreground"
            )}
          >
            <CalendarIcon data-icon="inline-start" />
            {selected ? formatDate(selected) : "Pick a date"}
          </Button>
        )}
      />
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (!date) return;
            router.push(`/dashboard?date=${toParam(date)}`);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
