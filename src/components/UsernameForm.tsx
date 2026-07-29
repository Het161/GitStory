"use client";

import { type FormEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { isValidUsername, normalizeUsername } from "@/lib/username";

const EXAMPLES = ["torvalds", "gaearon", "sindresorhus"];

/** Username input with inline submit, example chips, and an empty-submit shake. */
export default function UsernameForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function shake() {
    formRef.current?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-9px)" },
        { transform: "translateX(8px)" },
        { transform: "translateX(-5px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 380, easing: "ease-in-out" },
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const handle = normalizeUsername(username);
    if (!handle) {
      setError(null);
      shake();
      inputRef.current?.focus();
      return;
    }
    // Reject malformed handles here so they never cost a GitHub API call.
    if (!isValidUsername(handle)) {
      setError("That isn't a valid GitHub username.");
      shake();
      inputRef.current?.focus();
      return;
    }
    setError(null);
    startTransition(() => {
      router.push(`/story/${encodeURIComponent(handle)}`);
    });
  }

  function pickExample(name: string) {
    setUsername(name);
    setError(null);
    inputRef.current?.focus();
  }

  return (
    <div>
      <form ref={formRef} onSubmit={handleSubmit}>
        <div className="glow flex items-center gap-3 rounded-xl border border-border bg-bg-secondary px-4 py-3 transition-[border-color,box-shadow] duration-300 sm:px-5 sm:py-4">
          <span className="hidden shrink-0 select-none font-mono text-sm text-text-muted2 sm:inline">
            github.com/
          </span>
          <input
            ref={inputRef}
            type="text"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Try: torvalds"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="GitHub username"
            className="min-w-0 flex-1 bg-transparent font-mono text-[15px] text-text-primary outline-none placeholder:text-text-muted2"
          />
          <button
            type="submit"
            disabled={pending}
            className="shrink-0 border-l border-border pl-3 font-mono text-sm text-text-primary transition-colors hover:text-amber disabled:cursor-not-allowed disabled:text-text-muted2 sm:pl-4"
          >
            {pending ? "Generating…" : "Generate →"}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 font-mono text-sm text-amber">
          {error}
        </p>
      )}

      <div
        id="examples"
        className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 scroll-mt-24"
      >
        <span className="eyebrow text-text-muted2">Examples</span>
        {EXAMPLES.map((name, index) => (
          <span key={name} className="flex items-center gap-3">
            {index > 0 && <span className="text-text-muted2">·</span>}
            <button
              type="button"
              onClick={() => pickExample(name)}
              className="ul-link font-mono text-sm text-text-muted transition-colors hover:text-amber"
            >
              {name}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
