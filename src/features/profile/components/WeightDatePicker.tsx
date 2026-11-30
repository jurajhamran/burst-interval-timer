import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { localDateKey, parseDateKey } from "../measurements";

export interface WeightDatePickerProps {
  value: string;
  onChange: (dateKey: string) => void;
}

function formatDisplayDate(dateKey: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parseDateKey(dateKey));
}

export default function WeightDatePicker({
  value,
  onChange,
}: WeightDatePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="md"
            id="weight-date"
            className="w-full justify-start gap-2 font-normal"
          />
        }
      >
        <CalendarIcon className="size-4 text-muted-foreground" />
        {formatDisplayDate(value)}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={parseDateKey(value)}
          defaultMonth={parseDateKey(value)}
          onSelect={(next) => {
            if (!next) return;
            onChange(localDateKey(next.getTime()));
            setOpen(false);
          }}
          disabled={{ after: new Date() }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
