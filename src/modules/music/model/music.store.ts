import { create } from "zustand";
import { MUSIC } from "../config/music";

/** Which channel the music TV is on. `playing` only becomes true once a visitor picks one. */
interface MusicState {
  channelId: string;
  playing: boolean;
  tune: (id: string) => void;
}

export const useMusicStore = create<MusicState>()((set) => ({
  channelId: MUSIC[0].id,
  playing: false,
  tune: (channelId) => set({ channelId, playing: true }),
}));
