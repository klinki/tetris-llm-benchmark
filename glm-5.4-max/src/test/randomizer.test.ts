import { check, equal } from "./assert.js";
import { PIECE_TYPES } from "../game/pieces.js";
import { SevenBag } from "../game/randomizer.js";

/** A small deterministic pseudo-random generator, so a bag order can be replayed. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const ALL_TYPES = [...PIECE_TYPES].sort().join(",");

function take(bag: SevenBag, count: number): string[] {
  return Array.from({ length: count }, () => bag.next());
}

export function testRandomizer(): void {
  const bag = new SevenBag(seeded(42));
  const first = take(bag, 7);
  equal([...first].sort().join(","), ALL_TYPES, "a bag holds every piece exactly once");
  const second = take(bag, 7);
  equal([...second].sort().join(","), ALL_TYPES, "the next bag holds every piece exactly once too");
  check(first.join() !== second.join(), "consecutive bags are shuffled differently");

  const replay = take(new SevenBag(seeded(42)), 14);
  equal(replay.slice(0, 7).join(","), first.join(","), "the same seed replays the first bag");
  equal(replay.slice(7).join(","), second.join(","), "the same seed replays the second bag");

  equal(take(new SevenBag(), 7).sort().join(","), ALL_TYPES, "an unseeded bag is complete as well");
}
