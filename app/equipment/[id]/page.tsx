import db from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { wilsonExerciseNames } from "@/lib/wilson-exercises";
import { supplementaryEquipment } from "@/lib/exercise-equipment";

export const instant = false;

type Equipment = {
  id: number;
  name: string;
  type: string;
  description: string | null;
};

type Exercise = {
  id: number;
  name: string;
  muscle_group: string;
  equipment_id: number | null;
};

export default async function EquipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const equipmentId = Number(id);

  if (!Number.isSafeInteger(equipmentId) || equipmentId <= 0) {
    notFound();
  }

  const equipment = db
    .prepare("SELECT * FROM equipment WHERE id = ?")
    .get(equipmentId) as Equipment | undefined;

  if (!equipment) {
    notFound();
  }

  const supplementaryNames = Object.entries(supplementaryEquipment)
    .filter(([, requirements]) =>
      requirements.some(item => item.name === equipment.name)
    )
    .map(([name]) => name);

  const exercises = db.prepare(`
    SELECT id, name, muscle_group, equipment_id
    FROM exercises
    WHERE name IN (
      SELECT value FROM json_each(?)
    )
    AND (
      equipment_id = ?
      OR name IN (
        SELECT value FROM json_each(?)
      )
    )
    ORDER BY name
  `).all(
    JSON.stringify(wilsonExerciseNames),
    equipmentId,
    JSON.stringify(supplementaryNames)
  ) as Exercise[];

  const formatLabel = (value: string) =>
    value
      .split(" ")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <main className="page-shell">

      <Link href="/equipment" className="back-link">
        ← Back to Equipment Library
      </Link>

      <header className="page-heading">
        <div>
          <span className="eyebrow">EQUIPMENT LIBRARY</span>

          <h1>
            {equipment.name}<span className="blue-dot">.</span>
          </h1>

          <div className="flex flex-wrap gap-2 mt-4">
            <span className="rounded-full bg-[#e8efff] px-4 py-2 text-xs font-semibold text-[#1745b5]">
              {formatLabel(equipment.type)}
            </span>
          </div>
        </div>
      </header>

      <section className="card p-7">
        <span className="eyebrow">EQUIPMENT OVERVIEW</span>

        <h2 className="text-xl font-semibold mt-2 mb-4">
          About This Equipment
        </h2>

        <p className="leading-relaxed">
          {equipment.description || "No description available yet."}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

          <div className="rounded-xl bg-[#f6f7fb] p-5">
            <p className="text-xs muted font-medium mb-2">
              Equipment Type
            </p>

            <p className="text-lg font-semibold text-[#102555]">
              {formatLabel(equipment.type)}
            </p>
          </div>

          <div className="rounded-xl bg-[#edf2ff] p-5">
            <p className="text-xs text-[#617ca8] font-medium mb-2">
              Associated Exercises
            </p>

            <p className="text-2xl font-semibold text-[#102555]">
              {exercises.length}
            </p>
          </div>

        </div>
      </section>

      <section className="mt-10">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BUILD YOUR WORKOUT</span>

            <h2>
              Associated Exercises ({exercises.length})
            </h2>
          </div>
        </div>

        <p className="muted mb-5">
          Explore exercises that use this equipment as a
          primary station or supplementary accessory.
        </p>

        {exercises.length === 0 ? (
          <div className="empty-state">
            <h3>No associated exercises yet</h3>

            <p>
              No exercises in the Wilson exercise library
              currently use this equipment.
            </p>

            <Link href="/exercises" className="text-link">
              Browse Exercise Library →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

            {exercises.map(exercise => {
              const requirement = (
                supplementaryEquipment[exercise.name] ?? []
              ).find(item => item.name === equipment.name);

              const association =
                exercise.equipment_id === equipmentId
                  ? "Primary equipment"
                  : requirement?.optional
                    ? "Optional equipment"
                    : "Required accessory";

              return (
                <Link
                  key={exercise.id}
                  href={`/exercises/${exercise.id}`}
                  className="card p-6 flex flex-col hover:border-[#7194df] transition-colors"
                >
                  <div className="flex flex-wrap gap-2 mb-4">

                    <span className="rounded-full bg-[#e8efff] px-3 py-1.5 text-xs font-semibold text-[#1745b5]">
                      {exercise.muscle_group}
                    </span>

                    <span className="rounded-full bg-[#f6f7fb] px-3 py-1.5 text-xs text-[#596a84]">
                      {association}
                    </span>

                  </div>

                  <h3 className="text-lg font-semibold text-[#102555] mb-5">
                    {exercise.name}
                  </h3>

                  <div className="mt-auto border-t border-[#e5e9f1] pt-4 flex items-center justify-between">

                    <span className="text-link">
                      View Exercise Details
                    </span>

                    <span className="text-[#1745b5]">→</span>

                  </div>
                </Link>
              );
            })}

          </div>
        )}
      </section>

    </main>
  );
}
