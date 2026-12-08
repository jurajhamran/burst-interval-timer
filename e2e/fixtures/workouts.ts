import type { Workout } from "../../src/features/workouts/types/types";

export const fastWorkout: Workout = {
  id: "e2e-fast",
  name: "Fast Test",
  rounds: 1,
  items: [
    {
      id: "fast-work",
      type: "work",
      label: "Sprint",
      duration: 5,
    },
  ],
  prepare: { enabled: false, duration: 5 },
  roundRest: { enabled: false, duration: 30 },
  skipLastRest: true,
};

/** Includes non-ASCII characters so link encoding is exercised end to end. */
export const shareableWorkout: Workout = {
  id: "e2e-share",
  name: "Sunrise Mobility ☀️",
  rounds: 2,
  items: [
    {
      id: "share-work",
      type: "work",
      label: "Shoulder Rolls 🌊",
      duration: 20,
    },
    {
      id: "share-rest",
      type: "rest",
      label: "Rest",
      duration: 10,
    },
  ],
  prepare: { enabled: true, duration: 5 },
  roundRest: { enabled: false, duration: 30 },
  skipLastRest: true,
};
