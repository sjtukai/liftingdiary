"use client";

import { useState } from "react";
import { format, startOfDay } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type MockWorkout = {
  id: string;
  name: string;
  startedAt: Date;
  exerciseCount: number;
  setCount: number;
};

const today = new Date();

const MOCK_WORKOUTS: MockWorkout[] = [
  {
    id: "1",
    name: "Push Day — Chest & Triceps",
    startedAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 7, 15),
    exerciseCount: 5,
    setCount: 16,
  },
  {
    id: "2",
    name: "Evening Accessories",
    startedAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 18, 45),
    exerciseCount: 3,
    setCount: 9,
  },
];

const formatDate = (date: Date) => format(date, "do MMM yyyy");
const formatTime = (date: Date) => format(date, "h:mm a");

export default function DashboardPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  const selectedDayStart = date ? startOfDay(date).getTime() : null;
  const workouts =
    selectedDayStart === null
      ? []
      : MOCK_WORKOUTS.filter(
          (w) => startOfDay(w.startedAt).getTime() === selectedDayStart
        );

  return (
    <main className="flex flex-1 flex-col px-6 py-16 bg-zinc-50 dark:bg-black">
      <div className="mx-auto w-full max-w-2xl flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Pick a date to review the workouts you logged that day.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Date</label>
          <Popover>
            <PopoverTrigger
              render={(props) => (
                <Button
                  {...props}
                  variant="outline"
                  size="lg"
                  className={cn(
                    "w-full justify-start gap-2 font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon data-icon="inline-start" />
                  {date ? formatDate(date) : "Pick a date"}
                </Button>
              )}
            />
            <PopoverContent align="start" className="w-auto p-0">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                autoFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">
            {date
              ? `Workouts on ${formatDate(date)}`
              : "Workouts"}
          </h2>

          {workouts.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-sm text-muted-foreground">
                No workouts logged for this day.
              </CardContent>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {workouts.map((workout) => (
                <Card key={workout.id}>
                  <CardHeader>
                    <CardTitle>{workout.name}</CardTitle>
                    <CardDescription>
                      Started at {formatTime(workout.startedAt)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {workout.exerciseCount} exercises · {workout.setCount} sets
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
