import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const PRESETS = [
  { label: "25\nmin", minutes: 25 },
  { label: "50\nmin", minutes: 50 },
  { label: "5\nbreak", minutes: 5 },
];

export const FocusTimer = () => {
  const [durationSec, setDurationSec] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          toast.success("Focus session complete! Great work!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const selectPreset = (minutes) => {
    const total = minutes * 60;
    setRunning(false);
    setDurationSec(total);
    setSecondsLeft(total);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = durationSec > 0 ? secondsLeft / durationSec : 0;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-center text-sm font-semibold text-slate-200">
        Focus timer
      </h2>

      <div className="my-5 flex justify-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              strokeWidth="8"
              className="fill-none stroke-slate-800"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="fill-none stroke-indigo-500 transition-all duration-500"
            />
          </svg>
          <span className="absolute text-3xl font-bold tracking-tight text-white">
            {mins}:{secs}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {PRESETS.map((p) => {
          const isActive = durationSec === p.minutes * 60;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => selectPreset(p.minutes)}
              className={`cursor-pointer whitespace-pre-line rounded-lg border py-2 text-xs font-medium transition ${
                isActive
                  ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                  : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => {
            if (secondsLeft === 0) setSecondsLeft(durationSec);
            setRunning((r) => !r);
          }}
          className="flex-1 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          {running ? "Pause" : "Start focus"}
        </button>

        {(running || secondsLeft !== durationSec) && (
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(durationSec);
            }}
            className="cursor-pointer rounded-lg border border-slate-700 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            Reset
          </button>
        )}
      </div>
    </section>
  );
};
