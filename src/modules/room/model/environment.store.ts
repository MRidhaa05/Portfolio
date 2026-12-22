import { create } from "zustand";
import { timeForHour, type TimeOfDay } from "../config/timeOfDay";

/** Time of day in the room. `live` follows the visitor's own clock. */
interface EnvironmentState {
  time: TimeOfDay;
  live: boolean;
  /** Pick a time (turns live mode off). */
  setTime: (time: TimeOfDay) => void;
  setLive: (live: boolean) => void;
}

const now = () => {
  const d = new Date();
  return timeForHour(d.getHours() + d.getMinutes() / 60);
};

export const useEnvironmentStore = create<EnvironmentState>()((set) => ({
  time: "afternoon",
  live: false,
  setTime: (time) => set({ time, live: false }),
  setLive: (live) => set(live ? { live, time: now() } : { live }),
}));

/** Re-read the clock (called every minute while live). */
export function syncLiveTime() {
  const { live, time } = useEnvironmentStore.getState();
  const next = now();
  if (live && next !== time) useEnvironmentStore.setState({ time: next });
}
