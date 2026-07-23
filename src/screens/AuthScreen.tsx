import { useState, useRef } from "react";
import audioOn from "/images/audio/audioOn.png";
import audioOff from "/images/audio/audioOff.png";
import { useSession } from "../app/useSession";
import { Screen } from "../components/layout/Screen";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";

const NAME_MAX = 16;
const CODE_MAX = 12;

export function AuthScreen() {
  const { state, dispatch } = useSession();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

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
  const codeError =
    touched && code.trim().length < 4
      ? "An access code is required."
      : undefined;
  const ready = name.trim().length >= 2 && code.trim().length >= 4;

  function submit() {
    setTouched(true);
    if (!ready) return;
    dispatch({
      type: "auth/submit",
      name: name.trim(),
      code: code.trim().toUpperCase(),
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
      <header className="pt-10 text-center">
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

        <TextField
          variant="pill"
          label="Enter Code"
          value={code}
          maxLength={CODE_MAX}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="LAUREL21"
          className="tracking-[0.2em]"
          error={codeError}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />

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
