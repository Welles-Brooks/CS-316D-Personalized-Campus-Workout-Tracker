import db from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { wilsonExerciseNames } from "@/lib/wilson-exercises";
import { wilsonNames } from "@/lib/wilson-equipment";
import { supplementaryEquipment } from "@/lib/exercise-equipment";

export const instant = false;

type Exercise = {
  id: number;
  name: string;
  description: string | null;
  muscle_group: string;
  equipment_type: string;
  equipment_id: number | null;
  equipment_name: string | null;
};

type Equipment = {
  id: number;
  name: string;
  type: string;
};

export default async function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const exerciseId = Number(id);

  if (!Number.isSafeInteger(exerciseId) || exerciseId <= 0) {
    notFound();
  }

  const exercise = db.prepare(`
    SELECT
      ex.*,
      eq.name AS equipment_name
    FROM exercises ex
    LEFT JOIN equipment eq ON ex.equipment_id = eq.id
    WHERE ex.id = ?
      AND ex.name IN (
        SELECT value FROM json_each(?)
      )
  `).get(
    exerciseId,
    JSON.stringify(wilsonExerciseNames)
  ) as Exercise | undefined;

  if (!exercise) {
    notFound();
  }

  const additionalRequirements =
    supplementaryEquipment[exercise.name] ?? [];

  const additionalEquipment = db.prepare(`
    SELECT id, name, type
    FROM equipment
    WHERE name IN (
      SELECT value FROM json_each(?)
    )
      AND name IN (
        SELECT value FROM json_each(?)
      )
    ORDER BY name
  `).all(
    JSON.stringify(additionalRequirements.map(item => item.name)),
    JSON.stringify(wilsonNames)
  ) as Equipment[];

  const alternatives = db.prepare(`
    SELECT
      ex.*,
      eq.name AS equipment_name
    FROM exercises ex
    JOIN equipment eq ON ex.equipment_id = eq.id
    WHERE LOWER(ex.muscle_group) = LOWER(?)
      AND ex.id <> ?
      AND ex.equipment_id <> ?
      AND ex.name IN (
        SELECT value FROM json_each(?)
      )
      AND eq.name IN (
        SELECT value FROM json_each(?)
      )
    ORDER BY ex.name
  `).all(
    exercise.muscle_group,
    exercise.id,
    exercise.equipment_id ?? -1,
    JSON.stringify(wilsonExerciseNames),
    JSON.stringify(wilsonNames)
  ) as Exercise[];

  const steps = (exercise.description ?? "")
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);

  return (
    <main className="page-shell">
      <Link href="/exercises" className="back-link">
        ← Back to Exercise Library
      </Link>

      <header className="page-heading">
        <div>
          <span className="eyebrow">EXERCISE LIBRARY</span>
          <h1>{exercise.name}<span className="blue-dot">.</span></h1>

          <div className="flex flex-wrap gap-2 mt-4">
            <span className="rounded-full bg-[#e8efff] px-4 py-2 text-xs font-semibold text-[#1745b5]">
              {exercise.muscle_group}
            </span>
            <span className="rounded-full bg-white border border-[#e5e9f1] px-4 py-2 text-xs text-[#596a84]">
              {exercise.equipment_type}
            </span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-5 items-stretch">

        <section className="card p-7">
          <span className="eyebrow">EXERCISE GUIDE</span>

          <h2 className="text-xl font-semibold mt-2 mb-6">
            How to Perform
          </h2>

          {steps.length === 0 ? (
            <p className="muted">Instructions unavailable.</p>
          ) : (
            <ol className="space-y-5">
              {steps.map((step, index) => (
                <li key={index} className="flex gap-4 items-start">
                  <span className="flex shrink-0 items-center justify-center w-8 h-8 rounded-full bg-[#e8efff] text-[#1745b5] font-semibold">
                    {index + 1}
                  </span>

                  <p className="leading-relaxed pt-1">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-7 rounded-lg bg-[#f6f7fb] p-4">
            <p className="text-xs font-semibold text-[#596a84] mb-1">
              Training Tip
            </p>
            <p className="muted text-xs">
              Follow posted equipment instructions and use
              an appropriate resistance level.
            </p>
          </div>
        </section>

        <section className="card p-7">
          <span className="eyebrow">EXERCISE DETAILS</span>

          <h2 className="text-xl font-semibold mt-2 mb-5">
            Muscles &amp; Equipment
          </h2>

          <div className="bg-[#edf2ff] rounded-xl p-4 mb-6">
            <p className="text-xs text-[#617ca8] font-medium">
              Primary Muscle Group
            </p>
            <p className="text-lg font-semibold text-[#102555] mt-1">
              {exercise.muscle_group}
            </p>
          </div>

          <h3 className="font-semibold mb-3">
            Required Equipment
          </h3>

          {exercise.equipment_id !== null && (
            <Link
              href={`/equipment/${exercise.equipment_id}`}
              className="flex items-center justify-between gap-3 border-b last:border-b-0 border-[#e5e9f1] py-4 hover:text-[#1745b5]"
            >
              <div>
                <p className="font-semibold">
                  {exercise.equipment_name}
                </p>
                <p className="text-xs muted mt-1">
                  Primary equipment
                </p>
              </div>
              <span className="text-[#1745b5]">→</span>
            </Link>
          )}

          {additionalRequirements.map((requirement) => {
            const item = additionalEquipment.find(
              eq => eq.name === requirement.name
            );

            const details = (
              <>
                <div>
                  <p className="font-semibold">
                    {requirement.name}
                  </p>
                  <p className="text-xs muted mt-1">
                    {requirement.optional
                      ? "Optional equipment"
                      : "Required accessory"}
                  </p>
                </div>
                {item && (
                  <span className="text-[#1745b5]">→</span>
                )}
              </>
            );

            return item ? (
              <Link
                key={requirement.name}
                href={`/equipment/${item.id}`}
                className="flex items-center justify-between gap-3 border-b last:border-b-0 border-[#e5e9f1] py-4 hover:text-[#1745b5]"
              >
                {details}
              </Link>
            ) : (
              <div key={requirement.name} className="py-4">
                {details}
                <p className="text-xs muted">
                  Not listed in directory
                </p>
              </div>
            );
          })}
        </section>
      </div>

      <section className="mt-10">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE YOUR OPTIONS</span>
            <h2>Alternative Exercises ({alternatives.length})</h2>
          </div>
        </div>

        <p className="muted mb-5">
          Target the same primary muscle group using
          different equipment.
        </p>

        {alternatives.length === 0 ? (
          <div className="empty-state">
            <h3>No alternatives available</h3>
            <p>
              No exercises targeting this muscle group
              with different equipment are currently listed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {alternatives.map((alternative) => (
              <Link
                key={alternative.id}
                href={`/exercises/${alternative.id}`}
                className="card p-6 flex flex-col hover:border-[#7194df] transition-colors"
              >
                <span className="text-xs font-semibold text-[#617ca8]">
                  {alternative.muscle_group}
                </span>

                <h3 className="text-lg font-semibold text-[#102555] mt-2">
                  {alternative.name}
                </h3>

                <p className="muted text-sm mt-2 mb-5">
                  Equipment: {alternative.equipment_name}
                </p>

                <span className="text-link mt-auto">
                  View Exercise Details →
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
