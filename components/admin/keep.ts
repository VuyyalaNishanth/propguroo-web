import { startTransition, type FormEvent } from "react";

/**
 * React puts ticks, choices and lists back to their first value after every submit, even when it ended in an error.
 * For a form that holds its values in state: <form action={act} onSubmit={keep(act)}>.
 */
export const keep = (act: (f: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  startTransition(() => act(f));
};
