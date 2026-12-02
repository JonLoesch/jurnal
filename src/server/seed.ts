import type { Db } from "@/db/client";
import type { FieldType, Schedule } from "@/db/schema";
import * as j from "./journal";
import { requireOwner } from "./gate";

type MetricDef = { name: string; type: FieldType; config?: Record<string, unknown> };
type SectionDef = { name: string; schedule: Schedule; metrics: MetricDef[] };
type JurnalDef = { name: string; sections: SectionDef[] };

const weekly: Schedule = { count: 1, period: "week" };
const daily: Schedule = { count: 1, period: "day" };
const sets = (name: string, circuit: number, target = "7-12 reps"): MetricDef => ({ name, type: "sets", config: { unit: "lb", targetSets: 3, target, circuit } });
const yes = (name: string): MetricDef => ({ name, type: "yesno" });
const notes: MetricDef = { name: "Notes", type: "richtext" };

/** Jonathan's own jurnals: the structure he keeps, not demo data. Circuits and targets follow Briana's plans. */
export const MY_JURNALS: JurnalDef[] = [
  {
    name: "Fitness",
    sections: [
      {
        name: "Lower Body Workout",
        schedule: weekly,
        metrics: [
          sets("Barbell Squat", 1),
          sets("Trap Bar RDL", 1),
          sets("Single Leg Glute Bridge", 1),
          sets("Toe Raises", 1, "20 reps"),
          sets("1 Leg Step Up", 2),
          sets("Hamstring Curl", 2),
          sets("Stationary Lateral Lunge", 2),
          sets("Toe Press", 2, "20 reps"),
          sets("Elevated Forearm Plank", 3, "30 s"), // reps are seconds held
          sets("Oblique Lean", 3),
          notes,
        ],
      },
      {
        name: "Upper Body Workout",
        schedule: weekly,
        metrics: [
          sets("Bench Press", 1),
          sets("Overhead Press", 1),
          sets("Cable Overhead Triceps Extension", 1),
          sets("Farmers Carries", 1, "24-30"),
          sets("Cable Cross Lat Pull", 2),
          sets("Barbell Bent Over Row", 2),
          sets("EZ Bar Preacher Curls", 2),
          sets("Laying Toe Touches", 2, "10-12 reps"),
          notes,
        ],
      },
      { name: "TBD Workout", schedule: weekly, metrics: [notes] },
      {
        name: "Activity",
        schedule: daily,
        metrics: [
          { name: "Diet", type: "log" },
          { name: "Other activity", type: "log" },
        ],
      },
    ],
  },
  {
    name: "Habits",
    sections: [
      {
        name: "Morning",
        schedule: daily,
        metrics: [
          yes("Stretched"),
          yes("Woke up at a reasonable time"),
          yes("Made a plan for the day"),
          yes("Got some early sun"),
          { name: "Weight", type: "number", config: { unit: "lb" } }, // weighing in is a morning habit
          notes,
        ],
      },
      {
        name: "Evening",
        schedule: daily,
        metrics: [
          yes("Brushed my teeth"),
          yes("Got the things done I wanted to get done"),
          yes("Closed down my work at a reasonable time"),
          notes,
        ],
      },
    ],
  },
];

/** Create whatever of MY_JURNALS is missing for this account, matching by name. Safe to run again. */
export async function seedMyJurnals(db: Db, accountId: string, defs: JurnalDef[] = MY_JURNALS) {
  const created: string[] = [];
  for (const def of defs) {
    const existing = (await j.listMyJurnals(db, accountId)).find((x) => x.name === def.name);
    const jurnal = existing ?? (await j.createJurnal(db, accountId, def.name));
    if (!existing) created.push(def.name);
    for (const sdef of def.sections) {
      let { allSections, allMetrics } = await requireOwner(db, accountId, jurnal.id);
      let section = allSections.find((s) => !s.isDefault && s.name === sdef.name);
      if (!section) {
        section = await j.addSection(db, accountId, jurnal.id, sdef.name);
        await j.updateSection(db, accountId, section.id, { schedule: sdef.schedule });
        created.push(`${def.name} / ${sdef.name}`);
      }
      for (const mdef of sdef.metrics) {
        if (allMetrics.some((m) => m.sectionId === section!.id && m.name === mdef.name)) continue;
        await j.addMetric(db, accountId, section.id, { name: mdef.name, fieldType: mdef.type, config: mdef.config });
        created.push(`${def.name} / ${sdef.name} / ${mdef.name}`);
      }
      ({ allSections, allMetrics } = await requireOwner(db, accountId, jurnal.id));
    }
  }
  return created;
}
