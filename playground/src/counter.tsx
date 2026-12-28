import { useState } from "preact/hooks";

export function Counter({ start }: { start: number }) {
  const [count, setCount] = useState(start);
  return (
    <button onClick={() => setCount(count + 1)}>Subito dd! {count}</button>
  );
}
