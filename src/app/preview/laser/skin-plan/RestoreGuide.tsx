import { useRef, useState } from "react";
import { readCode, type GuideSnapshot } from "./return-code";
import { Button } from "@/components/ui/Button";

export function RestoreGuide({
  onRestore,
}: {
  onRestore: (guide: GuideSnapshot) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [invalid, setInvalid] = useState(false);
  function restore() {
    const guide = readCode(field.current?.value ?? "");
    if (!guide) {
      setInvalid(true);
      field.current?.focus();
      return;
    }
    onRestore(guide);
  }

  return (
    <details className="mb-6 border-b border-rule pb-3">
      <summary className="cursor-pointer py-3 text-sm font-medium underline underline-offset-4">
        Returning with a code?
      </summary>
      <p className="mb-4 max-w-xl text-sm leading-6">
        Enter the code from your latest saved guide. It restores your choices on
        this device and replaces what’s on this page. It can’t look up an
        appointment.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="w-full text-sm font-medium sm:w-64">
          Guide code
          <input
            ref={field}
            className="mt-2 block min-h-12 w-full border border-taupe px-3 text-base uppercase tracking-widest"
            type="text"
            maxLength={14}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            aria-invalid={invalid}
            aria-describedby={invalid ? "code-error" : undefined}
            onInput={() => setInvalid(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter") restore();
            }}
          />
        </label>
        <Button type="button" variant="dark" onClick={restore}>
          Open my guide
        </Button>
      </div>
      {invalid && (
        <p id="code-error" role="alert" className="mt-3 text-sm">
          Check the code on your saved copy. You can also start again below.
        </p>
      )}
    </details>
  );
}
