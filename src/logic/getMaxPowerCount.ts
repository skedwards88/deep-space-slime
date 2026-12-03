import type {PuzzleArray} from "./features";
import {features} from "./features";

export function getMaxPowerCount(puzzle: PuzzleArray): number {
  return puzzle.filter((feature) => feature === features.power).length;
}
