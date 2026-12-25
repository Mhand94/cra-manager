"use client";

import { cn } from "cn";
import { Lock } from "@/components/icons";
import { Fragment, useEffect, useRef, type KeyboardEvent } from "react";
import { canMove, getMinutes, isLineOpen, nextValue, roomFor, workedOn, type CraDay, type CraLine } from "@/domain/cra";
import { dayOfMonth, formatDateLong, formatNumber, isoWeek, startOfWeek, weekday, WEEKDAYS_LETTER } from "@/domain/dates";
import type { GridProps } from "./editor";

export const weeksOf = (days: CraDay[]) => [...Map.groupBy(days, (d) => startOfWeek(d.date)).values()];

const off = (d: CraDay) => d.weekend || d.holiday !== null;
const label = (v: number) => (v === 0.5 ? "½" : formatNumber(v));

/** Grille mensuelle : clic, glisser, clavier. Une ligne par mission, une colonne par jour. */
export function DesktopGrid(p: GridProps) {
  const { sheet, lines, entries, notes, totals, readOnly, activeKey, onActivate, onSet, onMove, onFill, onNote } = p;
  const { days, unit, dayMinutes } = sheet;
  const hours = unit === "hour";
  const root = useRef<HTMLDivElement>(null);
  const paint = useRef<{ key: string; value: number } | null>(null);
  const weeks = weeksOf(days);
  const active = lines.find((l) => l.key === activeKey);

  useEffect(() => {
    const stop = () => (paint.current = null);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const focusCell = (row: number, col: number) =>
    root.current?.querySelector<HTMLElement>(`[data-pos="${row}:${col}"]`)?.focus();

  const move = (e: KeyboardEvent, row: number, col: number): boolean => {
    const to: Record<string, [number, number]> = {
      ArrowLeft: [row, col - 1], ArrowRight: [row, col + 1], ArrowUp: [row - 1, col], ArrowDown: [row + 1, col],
      Home: [row, 0], End: [row, days.length - 1],
    };
    const target = to[e.key];
    if (!target) return false;
    e.preventDefault();
    focusCell(...target);
    return true;
  };

  const cycle = (line: CraLine, day: CraDay) => {
    const now = getMinutes(entries, line.key, day.date);
    return nextValue(now, roomFor(entries, line, day, unit, dayMinutes), dayMinutes);
  };

  const columns = { gridTemplateColumns: `minmax(164px, 232px) repeat(${days.length}, minmax(24px, 1fr)) 56px` };

  return (
    <div className="card relative hidden overflow-x-auto p-2 xl:block xl:p-3">
      {readOnly || !active ? null : (
        <p className="px-2 pb-2 text-sm text-muted-foreground">
          Cliquez ou glissez sur les jours. Un deuxième clic donne une demi-journée. Cliquez sur une semaine pour la remplir avec <strong className="font-semibold text-ink">{active.label}</strong>.
        </p>
      )}
      <div ref={root} role="grid" aria-label="Temps du mois" aria-readonly={readOnly} className="tabular min-w-[964px]">
        <div role="row" className="grid items-end" style={columns}>
          <span role="columnheader" className="sr-only">Mission</span>
          <span aria-hidden />
          {weeks.map((week) => {
            const n = isoWeek(week[0]!.date);
            const usable = !readOnly && active && week.some((d) => d.expected > 0);
            return (
              <div key={n} role="columnheader" aria-colspan={week.length} style={{ gridColumn: `span ${week.length}` }} className="mb-1 px-0.5">
              <button
                type="button"
                disabled={!usable}
                onClick={() => active && onFill(active, week)}
                className={cn(
                  "min-h-7 w-full overflow-hidden rounded-md text-xs font-semibold whitespace-nowrap",
                  usable ? "bg-canvas text-coal hover:bg-brand hover:text-surface" : "text-muted-foreground",
                )}
                title={usable ? `Remplir avec ${active.label}` : undefined}
              >
                {week.length > 2 ? `Sem. ${n}` : n}
                {usable ? <span className="sr-only">, remplir avec {active.label}</span> : null}
              </button>
              </div>
            );
          })}
          <span aria-hidden />
        </div>

        <div role="row" className="grid border-b border-border" style={columns}>
          <span role="columnheader" className="self-end px-2 pb-2 text-sm text-muted-foreground">{hours ? "Heures" : "Missions"}</span>
          {days.map((d) => {
            const note = notes[d.date];
            return (
              <div key={d.date} role="columnheader" className={cn("text-center", off(d) && "hatch bg-hairline/50")}>
                <button
                  type="button"
                  disabled={readOnly && !note}
                  onClick={() => (readOnly ? undefined : onNote(d.date))}
                  title={[formatDateLong(d.date), d.holiday, note].filter(Boolean).join("\n")}
                  aria-label={`${formatDateLong(d.date)}${d.holiday ? `, ${d.holiday}` : ""}${note ? `, commentaire : ${note}` : ""}${readOnly ? "" : ". Commenter"}`}
                  className={cn("relative block w-full rounded-sm pt-1 pb-2 leading-4", !readOnly && "hover:bg-hairline")}
                >
                  <span className="block text-xs text-muted-foreground">{WEEKDAYS_LETTER[weekday(d.date)]}</span>
                  <span className={cn("block text-sm font-semibold", off(d) && "text-muted-foreground")}>{dayOfMonth(d.date)}</span>
                  {note ? <span className="absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-brand" /> : null}
                </button>
              </div>
            );
          })}
          <span role="columnheader" className="self-end pr-2 pb-2 text-right text-sm text-muted-foreground">Jours</span>
        </div>

        {lines.map((line, row) => {
          const on = line.key === activeKey && !readOnly;
          const editable = !readOnly && line.editable !== null;
          return (
            <div key={line.key} role="row" className={cn("grid border-b border-border", on && "bg-canvas")} style={columns}>
              <div role="rowheader" className="relative flex min-w-0 items-center gap-2 py-1 pl-3">
                {on ? <span className="absolute inset-y-3 left-0 w-1 rounded-full bg-brand" aria-hidden /> : null}
                <button
                  type="button"
                  disabled={readOnly || !line.editable}
                  onClick={() => onActivate(line.key)}
                  className="min-w-0 flex-1 text-left"
                  title={`${line.label}\n${line.context}`}
                >
                  <span className="block truncate text-sm font-semibold">{line.label}</span>
                  <span className={cn("block truncate text-xs leading-6 text-muted-foreground", editable && "pr-20")}>{line.context}{line.editable ? "" : ", fermée"}</span>
                </button>
                {editable ? (
                  <button
                    type="button"
                    onClick={() => (onActivate(line.key), onFill(line))}
                    aria-label={`Compléter le mois avec ${line.label}`}
                    title="Remplir tous les jours encore libres"
                    className="absolute right-2 bottom-1 min-h-6 rounded-sm px-1 text-xs font-semibold text-coal underline underline-offset-2 hover:bg-brand hover:text-surface"
                  >
                    Compléter
                  </button>
                ) : null}
              </div>
              {days.map((day, col) => {
                const minutes = getMinutes(entries, line.key, day.date);
                const room = roomFor(entries, line, day, unit, dayMinutes);
                const swap = !readOnly && room === 0 && minutes === 0 && canMove(entries, line, day, unit);
                const locked = readOnly || (room === 0 && minutes === 0);
                const ratio = minutes / dayMinutes;
                const name = `${line.label}, ${formatDateLong(day.date)}`;
                const pos = `${row}:${col}`;
                return (
                  <div
                    key={day.date}
                    role="gridcell"
                    className={cn("px-px py-1", off(day) ? "hatch bg-hairline/50" : day.leaveMinutes >= day.expected && day.expected > 0 && "bg-sky/25")}
                  >
                    {hours && !readOnly ? (
                      <HourCell
                        pos={pos} name={name} minutes={minutes} disabled={locked}
                        onCommit={(m) => onSet(line, day, m)} onFocus={() => onActivate(line.key)}
                        onMove={(e) => move(e, row, col)}
                      />
                    ) : (
                      <button
                        type="button"
                        data-pos={pos}
                        tabIndex={on || (row === 0 && !active) ? (col === 0 ? 0 : -1) : row === 0 && col === 0 ? 0 : -1}
                        aria-disabled={locked && !swap}
                        title={swap ? `Passer ce jour sur ${line.label}` : undefined}
                        aria-label={`${name} : ${minutes ? `${formatNumber(ratio)} jour` : swap ? "déjà rempli sur une autre ligne, activer pour le déplacer ici" : isLineOpen(line, day.date) ? "vide" : "mission fermée"}`}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          if (swap) return onMove(line, day);
                          if (locked) return;
                          const value = cycle(line, day);
                          paint.current = { key: line.key, value };
                          if (e.pointerType !== "mouse") e.currentTarget.releasePointerCapture?.(e.pointerId);
                          onActivate(line.key);
                          onSet(line, day, value);
                        }}
                        onPointerEnter={() => {
                          const brush = paint.current;
                          if (!brush || brush.key !== line.key || locked || off(day)) return;
                          onSet(line, day, brush.value, true);
                        }}
                        // Clic simulé par une technologie d'assistance.
                        onClick={(e) => e.detail === 0 && (swap ? onMove(line, day) : !locked && onSet(line, day, cycle(line, day)))}
                        onKeyDown={(e) => {
                          if (move(e, row, col)) return;
                          if (swap && e.key === "1") return onMove(line, day);
                          if (locked) return;
                          const keys: Record<string, number> = { "1": dayMinutes, "5": dayMinutes / 2, "0": 0, Delete: 0, Backspace: 0 };
                          if (!(e.key in keys)) return;
                          e.preventDefault();
                          onSet(line, day, keys[e.key]!);
                          if (keys[e.key]) focusCell(row, col + 1);
                        }}
                        className={cn(
                          "relative flex h-10 w-full touch-none items-end justify-center overflow-hidden rounded-sm select-none",
                          swap ? "cursor-pointer hover:shadow-[inset_0_0_0_2px_var(--color-stone)]" : locked ? "cursor-default" : "shadow-ring-strong hover:shadow-[0_0_0_2px_var(--color-indigo)]",
                          !locked && !off(day) && "bg-surface",
                        )}
                      >
                        <span className="absolute inset-x-0 bottom-0 bg-coal transition-[height] duration-100" style={{ height: `${Math.min(1, ratio) * 100}%` }} aria-hidden />
                        {minutes ? (
                          <span className={cn("relative text-xs font-semibold text-surface", ratio >= 1 ? "mb-3" : "mb-0.5")}>
                            {hours ? formatNumber(minutes / 60) : label(ratio)}
                          </span>
                        ) : null}
                      </button>
                    )}
                  </div>
                );
              })}
              <div role="gridcell" className="self-center pr-2 text-right font-semibold">{formatNumber(totals.byLine[line.key] ?? 0)}</div>
            </div>
          );
        })}

        {totals.absent > 0 ? (
          <div role="row" className="grid border-b border-border" style={columns}>
            <div role="rowheader" className="flex items-center gap-2 py-1 pl-3">
              <div className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Absences</span>
                <span className="block truncate text-xs text-muted-foreground">{[...new Set(days.flatMap((d) => d.leaves.map((l) => l.label)))].join(", ")}</span>
              </div>
              <Lock className="mr-2 size-4 text-muted-foreground" aria-label="Verrouillées, issues des congés validés" />
            </div>
            {days.map((d) => {
              const ratio = d.leaveMinutes / dayMinutes;
              return (
                <div key={d.date} role="gridcell" aria-label={ratio ? `Absence, ${formatDateLong(d.date)} : ${formatNumber(ratio)} jour` : undefined} className={cn("px-px py-1", off(d) && "hatch bg-hairline/50")}>
                  {ratio ? (
                    <span className="relative flex h-10 items-end justify-center overflow-hidden rounded-sm bg-surface shadow-ring">
                      <span className="absolute inset-x-0 bottom-0 bg-sky" style={{ height: `${ratio * 100}%` }} aria-hidden />
                      <span className={cn("relative text-xs font-semibold", ratio >= 1 ? "mb-3" : "mb-0.5")}>{label(ratio)}</span>
                    </span>
                  ) : null}
                </div>
              );
            })}
            <div role="gridcell" className="self-center pr-2 text-right font-semibold">{formatNumber(totals.absent)}</div>
          </div>
        ) : null}

        <div role="row" className="grid" style={columns}>
          <div role="rowheader" className="py-3 pl-3 text-sm font-semibold">Total par jour</div>
          {days.map((d, i) => {
            const sum = (workedOn(entries, d.date) + d.leaveMinutes) / dayMinutes;
            const missing = totals.missing.includes(d.date);
            return (
              <Fragment key={d.date}>
                <div role="gridcell" data-col={i} className={cn("py-3 text-center text-xs font-semibold", off(d) && "hatch bg-hairline/50", missing && "text-muted-foreground")}>
                  {sum ? (hours ? formatNumber((sum * dayMinutes) / 60) : label(sum)) : missing ? <span aria-label="Manquant">·</span> : null}
                </div>
              </Fragment>
            );
          })}
          <div role="gridcell" className="self-center pr-2 text-right font-semibold">{formatNumber(totals.worked + totals.absent)}</div>
        </div>
      </div>
    </div>
  );
}

/** Saisie horaire : « 7 », « 3,5 » ou « 7h30 ». */
function HourCell({
  pos, name, minutes, disabled, onCommit, onFocus, onMove,
}: {
  pos: string;
  name: string;
  minutes: number;
  disabled: boolean;
  onCommit: (minutes: number) => void;
  onFocus: () => void;
  onMove: (e: KeyboardEvent) => boolean;
}) {
  const shown = minutes ? formatNumber(minutes / 60) : "";
  return (
    <input
      key={shown}
      data-cell
      data-pos={pos}
      inputMode="decimal"
      defaultValue={shown}
      disabled={disabled}
      aria-label={`${name}, en heures`}
      onFocus={(e) => (onFocus(), e.currentTarget.select())}
      onBlur={(e) => {
        const value = parseHours(e.currentTarget.value);
        if (value === null) e.currentTarget.value = shown;
        else if (value !== minutes) onCommit(value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        else onMove(e);
      }}
      className={cn(
        "h-10 w-full rounded-sm text-center text-xs font-semibold",
        disabled ? "bg-transparent" : minutes ? "bg-coal text-surface" : "bg-surface shadow-ring-strong",
      )}
    />
  );
}

export function parseHours(text: string): number | null {
  const t = text.trim().toLowerCase();
  if (!t) return 0;
  const clock = /^(\d{1,2})\s*[h:]\s*(\d{0,2})$/.exec(t);
  const minutes = clock ? Number(clock[1]) * 60 + Number(clock[2] || 0) : Math.round(Number(t.replace(",", ".")) * 60);
  return Number.isFinite(minutes) && minutes >= 0 && minutes <= 24 * 60 ? minutes : null;
}
