// Favorite schedules (S3-12). A favorite is saved with the exact sections shown, so any section
// swaps the student made are saved with it (spec "Data": FavoriteSchedules).
import { sectionName } from "@/data/sections";
import type { FavoriteSchedules, Schedule, Section } from "./types";

/** The same sections in any order give the same key, e.g. "BFIN 322-02 ECON 355-02". */
export function scheduleKey(sections: Section[]): string {
  return sections.map(sectionName).sort().join(" ");
}

export function isFavorite(favorites: FavoriteSchedules, sections: Section[]): boolean {
  const key = scheduleKey(sections);
  return favorites.some((f) => scheduleKey(f.sections) === key);
}

/** Adds the schedule if it isn't a favorite yet; removes it if it is. Never changes the list passed in. */
export function toggleFavorite(favorites: FavoriteSchedules, schedule: Schedule): FavoriteSchedules {
  const key = scheduleKey(schedule.sections);
  return isFavorite(favorites, schedule.sections)
    ? favorites.filter((f) => scheduleKey(f.sections) !== key)
    : [...favorites, schedule];
}

/** A short line for the Favorites list: "BFIN 322-02 · ECON 355-02 · BMIS 445-01". */
export function favoriteLabel(schedule: Schedule): string {
  return schedule.sections.map(sectionName).join(" · ");
}
