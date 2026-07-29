import { countStories } from "@/lib/story-cache";
import { formatNumber } from "@/lib/utils";

/**
 * The real number of stories generated, read from the stories collection.
 *
 * This replaced a hardcoded counter that started at 2,481 and ticked up on a
 * random timer. If the count is unavailable, nothing is claimed at all.
 */
export default async function StoriesCount({
  className,
}: {
  className?: string;
}) {
  const count = await countStories();
  if (count === null) return null;

  return (
    <span className={className}>
      {count === 0
        ? "No stories written yet — be the first"
        : `${formatNumber(count)} ${count === 1 ? "story" : "stories"} written so far`}
    </span>
  );
}
