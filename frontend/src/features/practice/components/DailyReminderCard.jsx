import { useState } from "react";
import toast from "react-hot-toast";

export const DailyReminderCard = ({ topicLabel }) => {
  const [time, setTime] = useState(
    () => localStorage.getItem("reporecall_reminder_time") || "20:00"
  );
  const [enabled, setEnabled] = useState(
    () =>
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );

  const handleTimeChange = (newTime) => {
    setTime(newTime);
    localStorage.setItem("reporecall_reminder_time", newTime);
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === "undefined") {
      toast.error("Browser notifications are not supported on this device.");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setEnabled(true);
      toast.success(`Daily reminder enabled for ${time}!`);
      new Notification("RepoRecall", {
        body: `Aaj revise karo: ${topicLabel || "your next coding topic"}`,
      });
    } else {
      toast.error("Notification permission denied.");
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-sm font-semibold text-slate-200">Daily reminder</h2>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-400">Time</span>
        <input
          type="time"
          value={time}
          onChange={(e) => handleTimeChange(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="mt-4 rounded-xl bg-slate-100 p-3.5 text-slate-900 shadow-sm">
        <p className="text-xs font-bold text-slate-950">RepoRecall</p>
        <p className="mt-0.5 text-xs text-slate-700">
          Aaj revise karo: {topicLabel || "context + useEffect"}
        </p>
      </div>

      <button
        type="button"
        onClick={handleEnableNotifications}
        className="mt-4 w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800"
      >
        {enabled
          ? `Notifications active (${time})`
          : "Enable phone notifications"}
      </button>
    </section>
  );
};
