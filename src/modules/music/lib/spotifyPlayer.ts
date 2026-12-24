/**
 * Spotify's iFrame API: their embed player, plus play/pause from our own code.
 * https://developer.spotify.com/documentation/embeds/references/iframe-api
 * It needs no Spotify app, key or secret. The script is only fetched the first time
 * something is played, so visitors who never touch the TV don't contact Spotify.
 */
const SCRIPT = "https://open.spotify.com/embed/iframe-api/v1";
const TIMEOUT = 15_000;

export interface SpotifyPlayback {
  playingURI?: string;
  isPaused: boolean;
  isBuffering: boolean;
  /** Milliseconds. */
  duration: number;
  position: number;
}

export interface SpotifyController {
  loadEntity: (link: string) => void;
  play: () => void;
  togglePlay: () => void;
  destroy: () => void;
  addListener(event: "ready", listener: () => void): void;
  addListener(event: "playback_update", listener: (e: { data: SpotifyPlayback }) => void): void;
}

interface SpotifyIframeApi {
  createController: (
    element: HTMLElement,
    options: { url: string; width: string | number; height: string | number },
    onCreated: (controller: SpotifyController) => void,
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIframeApi) => void;
  }
}

let loading: Promise<SpotifyIframeApi> | null = null;

/** Loads the API once. Rejects when it's blocked or offline; the next call tries again. */
export function loadSpotifyApi(): Promise<SpotifyIframeApi> {
  loading ??= new Promise<SpotifyIframeApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error("Spotify's player didn't load"));
    };
    const timer = window.setTimeout(fail, TIMEOUT);
    window.onSpotifyIframeApiReady = (api) => {
      window.clearTimeout(timer);
      resolve(api);
    };
    script.src = SCRIPT;
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timer);
      fail();
    };
    document.body.append(script);
  });
  return loading;
}
