import { useEffect, useState } from "react";

export const RepoNotesForm = ({ repo, saving, onSave }) => {
  const [notes, setNotes] = useState(repo.notes || "");
  const [tagsInput, setTagsInput] = useState((repo.tags || []).join(", "));

  useEffect(() => {
    setNotes(repo.notes || "");
    setTagsInput((repo.tags || []).join(", "));
  }, [repo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    onSave({ notes, tags });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
    >
      <h2 className="text-lg font-semibold text-white">Personal Notes &amp; Tags</h2>
      <p className="mt-1 text-xs text-slate-400">
        Your notes and tags are preserved across GitHub repo syncs.
      </p>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="repo-notes"
            className="mb-1.5 block text-sm font-medium text-slate-300"
          >
            Notes
          </label>
          <textarea
            id="repo-notes"
            rows={4}
            maxLength={5000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write what you built, key patterns, or things to remember..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="repo-tags"
            className="mb-1.5 block text-sm font-medium text-slate-300"
          >
            Tags (comma separated)
          </label>
          <input
            id="repo-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="jwt, express, portfolio"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Notes & Tags"}
        </button>
      </div>
    </form>
  );
};
