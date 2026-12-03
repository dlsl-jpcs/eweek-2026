import { useEffect, useState, useRef } from "react";
import { anySessionReady, fetchEventSessionStatus } from "../api/endpoints/eventSessions";
import audioOn from "/images/audio/audioOn.png";
import audioOff from "/images/audio/audioOff.png";
import { useSession } from "../app/useSession";
import { Screen } from "../components/layout/Screen";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";

const NAME_MAX = 16;
const SESSION_PIN_MAX = 12;
const SESSION_CHECK_MS = 5000;

export function AuthScreen() {
  const { state, dispatch } = useSession();
  const [name, setName] = useState("");
  const [sessionPin, setSessionPin] = useState("");
  const [touched, setTouched] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);

  // The PIN field only appears while an IT or CS session is taking players.
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      fetchEventSessionStatus()
        .then((status) => {
          if (!cancelled) setSessionOpen(anySessionReady(status.sessions));
        })
        .catch((error: unknown) => {
          // Keep the last known state; normal sign-in works either way and the next check retries.
          console.warn("Could not check the event sessions", error);
        });
    };
    check();
    const interval = setInterval(check, SESSION_CHECK_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const toggleMusic = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }

    setIsPlaying(!isPlaying);
  };

  const nameError =
    touched && name.trim().length < 2 ? "Tell the grove your name." : undefined;
  // While a session is open, every player needs its PIN; there is no normal queue.
  const pinMissing = sessionOpen && sessionPin.trim() === "";
  const pinError = touched && pinMissing ? "Enter your session PIN." : undefined;
  const ready = name.trim().length >= 2 && !pinMissing;

  function submit() {
    setTouched(true);
    if (!ready) return;
    dispatch({
      type: "auth/submit",
      name: name.trim(),
      sessionPin: sessionOpen ? sessionPin.trim() : "",
    });
  }

  return (
    <Screen className="justify-between">
      <audio ref={audioRef} loop>
        <source src="/sounds/BGM.MP3" type="audio/mpeg" />
      </audio>

      <button onClick={toggleMusic} className="absolute">
        <img
          src={isPlaying ? audioOn : audioOff}
          alt={isPlaying ? "Music On" : "Music Off"}
          width={20}
          height={20}
          className="z-50"
        />
      </button>
      <header className="pt-10 text-center flex flex-col items-center">
        <img 
          src="/images/logo/eweekgamelogo.png" 
          alt="E-Week Logo" 
          className="w-28 h-28 mb-6 drop-shadow-[0_0_15px_rgba(134,59,255,0.3)]"
        />
        <h1 className="font-display text-[38px] leading-none text-royal-500 text-pixel-outline">
          BowLAGA
        </h1>
        <p className="mt-5 font-display text-[9px] leading-relaxed tracking-widest text-parchment uppercase text-pixel-shadow">
          Bow of Artemis
        </p>
      </header>

      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-2">
          <TextField
            variant="pill"
            label="Hunter's Name"
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            autoCapitalize="words"
            placeholder="ARTEMIS"
            error={nameError}
            onChange={(e) => setName(e.target.value)}
          />
          <p className="text-center font-display text-[7px] tracking-widest text-blood-500 uppercase animate-pulse">
            * Please use your real name
          </p>
        </div>

        {sessionOpen && (
          <TextField
            variant="pill"
            label="Session PIN"
            value={sessionPin}
            maxLength={SESSION_PIN_MAX}
            autoComplete="off"
            autoCapitalize="characters"
            error={pinError}
            onChange={(e) => setSessionPin(e.target.value)}
          />
        )}


        {state.error && (
          <p
            role="alert"
            className="rounded-lg border-2 border-ink-900 bg-blood-600/90 px-3 py-2 text-center text-xs text-parchment"
          >
            {state.error}
          </p>
        )}

        <Button
          type="submit"
          variant="play"
          disabled={!ready}
          className="mx-auto w-44"
        >
          Play
        </Button>
      </form>

      <footer className="pb-3 text-center font-display text-[8px] tracking-widest text-parchment/80 uppercase text-pixel-shadow">
        E-Week 2026
      </footer>
    </Screen>
  );
}
