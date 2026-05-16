"use client";

import { useEffect, useState } from "react";
import { formatNumber } from "@/lib/utils";

const START = 2481;

/** Live "stories generated this week" counter that ticks up by 1 at random ~3s intervals. */
export default function LiveCounter() {
  const [count, setCount] = useState(START);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const schedule = () => {
      timer = setTimeout(
        () => {
          setCount((c) => c + 1);
          schedule();
        },
        2200 + Math.random() * 1800,
      );
    };

    schedule();
    return () => clearTimeout(timer);
  }, []);

  return <span>{formatNumber(count)} stories generated this week</span>;
}
