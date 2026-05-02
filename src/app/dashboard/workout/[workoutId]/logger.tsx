"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  addExerciseToWorkoutAction,
  addSetAction,
  deleteSetAction,
  deleteWorkoutExerciseAction,
  reorderWorkoutExercisesAction,
} from "./actions";
import type { WorkoutExerciseWithSets } from "@/data/workout-exercises";

type CatalogEntry = { id: string; name: string };

interface WorkoutLoggerProps {
  workoutId: string;
  workoutExercises: WorkoutExerciseWithSets[];
  catalog: CatalogEntry[];
}

export function WorkoutLogger({
  workoutId,
  workoutExercises,
  catalog,
}: WorkoutLoggerProps) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Exercises</h2>
      </div>

      {workoutExercises.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            <p>No exercises added yet. Pick one below to start logging.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {workoutExercises.map((we, index) => (
            <ExerciseCard
              key={we.id}
              workoutId={workoutId}
              workoutExercise={we}
              index={index}
              total={workoutExercises.length}
              orderedIds={workoutExercises.map((w) => w.id)}
            />
          ))}
        </div>
      )}

      <ExercisePicker workoutId={workoutId} catalog={catalog} />
    </section>
  );
}

interface ExerciseCardProps {
  workoutId: string;
  workoutExercise: WorkoutExerciseWithSets;
  index: number;
  total: number;
  orderedIds: string[];
}

function ExerciseCard({
  workoutId,
  workoutExercise,
  index,
  total,
  orderedIds,
}: ExerciseCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const move = (direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= total) return;
    const next = [...orderedIds];
    [next[index], next[target]] = [next[target], next[index]];

    setError(null);
    startTransition(async () => {
      try {
        await reorderWorkoutExercisesAction({
          workoutId,
          orderedIds: next,
        });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not reorder");
      }
    });
  };

  const remove = () => {
    setError(null);
    startTransition(async () => {
      try {
        await deleteWorkoutExerciseAction({
          id: workoutExercise.id,
          workoutId,
        });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete");
      }
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle>{workoutExercise.exerciseName}</CardTitle>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => move("up")}
            disabled={isPending || index === 0}
            aria-label="Move up"
          >
            <ArrowUp className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => move("down")}
            disabled={isPending || index === total - 1}
            aria-label="Move down"
          >
            <ArrowDown className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={remove}
            disabled={isPending}
            aria-label="Delete exercise"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SetList
          workoutId={workoutId}
          workoutExerciseId={workoutExercise.id}
          sets={workoutExercise.sets}
        />
        <AddSetForm
          workoutId={workoutId}
          workoutExerciseId={workoutExercise.id}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}

interface SetListProps {
  workoutId: string;
  workoutExerciseId: string;
  sets: WorkoutExerciseWithSets["sets"];
}

function SetList({ workoutId, sets }: SetListProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (sets.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No sets logged yet.</p>
    );
  }

  const remove = (id: string) => {
    setPendingId(id);
    startTransition(async () => {
      try {
        await deleteSetAction({ id, workoutId });
        router.refresh();
      } finally {
        setPendingId(null);
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-3 text-xs font-medium text-muted-foreground">
        <span>Set</span>
        <span>Weight</span>
        <span>Reps</span>
        <span className="sr-only">Actions</span>
      </div>
      {sets.map((s) => (
        <div
          key={s.id}
          className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-3 text-sm"
        >
          <span className="font-medium">{s.setNumber}</span>
          <span>{s.weight ?? "-"}</span>
          <span>{s.reps ?? "-"}</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => remove(s.id)}
            disabled={pendingId === s.id}
            aria-label={`Delete set ${s.setNumber}`}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}

interface AddSetFormProps {
  workoutId: string;
  workoutExerciseId: string;
}

function AddSetForm({ workoutId, workoutExerciseId }: AddSetFormProps) {
  const router = useRouter();
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const weightNum = Number(weight);
    const repsNum = Number(reps);
    if (!Number.isFinite(weightNum) || weightNum < 0) {
      setError("Weight must be a non-negative number");
      return;
    }
    if (!Number.isInteger(repsNum) || repsNum < 0) {
      setError("Reps must be a non-negative integer");
      return;
    }

    startTransition(async () => {
      try {
        await addSetAction({
          workoutExerciseId,
          workoutId,
          weight: weightNum,
          reps: repsNum,
        });
        setWeight("");
        setReps("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add set");
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-[1fr_1fr_auto] items-end gap-3"
    >
      <div className="flex flex-col gap-1">
        <Label htmlFor={`weight-${workoutExerciseId}`} className="text-xs">
          Weight
        </Label>
        <Input
          id={`weight-${workoutExerciseId}`}
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="100"
          required
          disabled={isPending}
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`reps-${workoutExerciseId}`} className="text-xs">
          Reps
        </Label>
        <Input
          id={`reps-${workoutExerciseId}`}
          type="number"
          inputMode="numeric"
          step="1"
          min="0"
          value={reps}
          onChange={(e) => setReps(e.target.value)}
          placeholder="5"
          required
          disabled={isPending}
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Adding..." : "Add set"}
      </Button>
      {error && (
        <p className="col-span-3 text-sm text-destructive">{error}</p>
      )}
    </form>
  );
}

interface ExercisePickerProps {
  workoutId: string;
  catalog: CatalogEntry[];
}

function ExercisePicker({ workoutId, catalog }: ExercisePickerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const trimmed = search.trim();
  const matchesExisting = catalog.some(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase()
  );
  const canCreate = trimmed.length > 0 && !matchesExisting;

  const pickExisting = (exerciseId: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await addExerciseToWorkoutAction({ workoutId, exerciseId });
        setOpen(false);
        setSearch("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add exercise");
      }
    });
  };

  const createNew = () => {
    setError(null);
    startTransition(async () => {
      try {
        await addExerciseToWorkoutAction({
          workoutId,
          newExerciseName: trimmed,
        });
        setOpen(false);
        setSearch("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add exercise");
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button variant="outline" disabled={isPending}>
              {isPending ? "Adding..." : "Add exercise"}
            </Button>
          }
        />
        <PopoverContent className="w-[320px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder="Search or create an exercise..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {canCreate ? null : "No exercises found."}
              </CommandEmpty>
              <CommandGroup heading="Exercises">
                {catalog.map((c) => (
                  <CommandItem
                    key={c.id}
                    value={c.name}
                    onSelect={() => pickExisting(c.id)}
                  >
                    {c.name}
                  </CommandItem>
                ))}
              </CommandGroup>
              {canCreate && (
                <CommandGroup heading="Create new">
                  <CommandItem value={`__create__${trimmed}`} onSelect={createNew}>
                    Create &ldquo;{trimmed}&rdquo;
                  </CommandItem>
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
