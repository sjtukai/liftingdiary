import Link from "next/link";
import { format, isValid, parseISO } from "date-fns";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMyWorkoutsForDate } from "@/data/workouts";

import { DateSelector } from "./date-selector";

export const dynamic = "force-dynamic";

const formatDate = (date: Date) => format(date, "do MMM yyyy");
const formatTime = (date: Date) => format(date, "h:mm a");

function parseDateParam(raw: string | string[] | undefined): Date {
  if (typeof raw === "string") {
    const parsed = parseISO(raw);
    if (isValid(parsed)) return parsed;
  }
  return new Date();
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const selectedDate = parseDateParam(dateParam);
  const workouts = await getMyWorkoutsForDate(selectedDate);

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
          <DateSelector selected={selectedDate} />
        </div>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">
              Workouts on {formatDate(selectedDate)}
            </h2>
            <Link
              href="/dashboard/workout/new"
              className={buttonVariants()}
            >
              Log new workout
            </Link>
          </div>

          {workouts.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-sm text-muted-foreground">
                <p>No workouts logged for this day.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {workouts.map((workout) => (
                <Link
                  key={workout.id}
                  href={`/dashboard/workout/${workout.id}`}
                  className="rounded-xl transition-colors hover:bg-muted/50"
                >
                  <Card>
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
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
