"use client";
// The Favorites button in the top left of the results screen (S3-12). It opens a list of every
// starred schedule; clicking one shows it on the calendar.
import { useState } from "react";
import { favoriteLabel, scheduleKey } from "@/lib/favorites";
import type { FavoriteSchedules, Schedule } from "@/lib/types";

interface Props {
  favorites: FavoriteSchedules;
  /** The favorite on the calendar now, if any. */
  showing: Schedule | null;
  onShow: (schedule: Schedule) => void;
}

export default function FavoritesList({ favorites, showing, onShow }: Props) {
  const [open, setOpen] = useState(false);
  const showingKey = showing ? scheduleKey(showing.sections) : null;

  return (
    <div className="mb-3">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-xl border border-warn bg-warn-soft px-3 py-2 text-left text-sm font-bold text-warn hover:opacity-90"
      >
        <span>
          <span aria-hidden="true">★ </span>Favorites ({favorites.length})
        </span>
        <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="mt-2 rounded-xl border border-line bg-surface p-2">
          {favorites.length === 0 ? (
            <p className="p-1 text-sm text-muted">No favorites yet. Click ☆ on a schedule to add it.</p>
          ) : (
            <ul aria-label="Favorites" className="flex flex-col gap-1">
              {favorites.map((f, i) => {
                const key = scheduleKey(f.sections);
                return (
                  <li key={key}>
                    <button
                      onClick={() => {
                        onShow(f);
                        setOpen(false);
                      }}
                      aria-current={key === showingKey ? "true" : undefined}
                      className={`w-full rounded-lg px-2 py-1.5 text-left text-xs hover:bg-page ${
                        key === showingKey ? "bg-accent-soft font-semibold text-accent" : ""
                      }`}
                    >
                      <b className="block text-sm">Favorite {i + 1}</b>
                      {favoriteLabel(f)}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
