import Link from "next/link";
import { wilsonExerciseNames } from "@/lib/wilson-exercises";
import db from "@/lib/db";

export const instant = false;

type Exercise = {
  id: number;
  name: string;
  description: string | null;
  muscle_group: string;
  equipment_type: string;
  equipment_name: string | null;
  equipment_id: number | null;
};

export default async function ExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    muscle?: string;
    type?: string;
  }>;
}) {
  const params = await searchParams;

  const search = params.search ?? "";
  const muscle = params.muscle ?? "";
  const type = params.type ?? "";

  
const exercises = db.prepare(`
    SELECT
    ex.id,
    ex.name,
    ex.description,
    ex.muscle_group,
    ex.equipment_type,
    eq.name AS equipment_name,
    eq.id AS equipment_id
    FROM exercises ex
    LEFT JOIN equipment eq ON ex.equipment_id = eq.id
    WHERE ex.name IN (
    SELECT value FROM json_each(?)
    )
    AND ex.name LIKE ?
    AND (? = '' OR LOWER(ex.muscle_group) = ?)
    AND (? = '' OR LOWER(ex.equipment_type) = ?)
    ORDER BY ex.name
    `).all(
    JSON.stringify(wilsonExerciseNames),
    `%${search}%`,
    muscle,
    muscle,
    type,
    type
) as Exercise[];

const muscles = db.prepare(`
    SELECT DISTINCT LOWER(muscle_group) AS muscle_group
    FROM exercises
    WHERE name IN (SELECT value FROM json_each(?))
    ORDER BY muscle_group
    `).all(
    JSON.stringify(wilsonExerciseNames)
) as { muscle_group: string }[];

const types = db.prepare(`
    SELECT DISTINCT LOWER(equipment_type) AS equipment_type
    FROM exercises
    WHERE name IN (SELECT value FROM json_each(?))
    ORDER BY equipment_type
    `).all(
    JSON.stringify(wilsonExerciseNames)
) as { equipment_type: string }[];

  const formatLabel = (value: string) =>
    value
      .split(" ")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const fieldStyle =
    "w-full rounded-lg border border-[#dce2ed] bg-white px-4 py-3 text-sm outline-none focus:border-[#1745b5]";

  return (
    <main className="page-shell">

      <header className="page-heading">
        <div>
          <span className="eyebrow">
            WILSON RECREATION CENTER
          </span>

          <h1>
            Exercise Library<span className="blue-dot">.</span>
          </h1>

          <p className="muted mt-3">
            Explore exercises by muscle group and available
            equipment at Wilson.
          </p>
        </div>
      </header>

      <section className="card p-6 mb-8">
        <span className="eyebrow">FIND YOUR EXERCISE</span>

        <h2 className="text-xl font-semibold mt-2 mb-5">
          Search &amp; Filter
        </h2>

        <form
          action="/exercises"
          method="GET"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] gap-4 items-end"
        >
          <label className="block">
            <span className="block text-sm font-medium mb-2">
              Exercise name
            </span>

            <input
              name="search"
              placeholder="Search exercises..."
              defaultValue={search}
              className={fieldStyle}
            />
          </label>

          <label className="block">
            <span className="block text-sm font-medium mb-2">
              Muscle group
            </span>

            <select
              name="muscle"
              defaultValue={muscle}
              className={fieldStyle}
            >
              <option value="">All muscle groups</option>

              {muscles.map(m => (
                <option
                  key={m.muscle_group}
                  value={m.muscle_group}
                >
                  {formatLabel(m.muscle_group)}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-sm font-medium mb-2">
              Equipment type
            </span>

            <select
              name="type"
              defaultValue={type}
              className={fieldStyle}
            >
              <option value="">All equipment types</option>

              {types.map(t => (
                <option
                  key={t.equipment_type}
                  value={t.equipment_type}
                >
                  {formatLabel(t.equipment_type)}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="rounded-lg bg-[#1745b5] px-6 py-3 text-sm font-semibold text-white hover:bg-[#12368e] transition-colors"
          >
            Search
          </button>
        </form>

        {(search || muscle || type) && (
          <Link
            href="/exercises"
            className="text-link inline-block mt-4"
          >
            Clear all filters
          </Link>
        )}
      </section>

      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE THE LIBRARY</span>
            <h2>Exercise Directory ({exercises.length})</h2>
          </div>
        </div>

        {exercises.length === 0 ? (
          <div className="empty-state">
            <h3>No exercises found</h3>
            <p>Try changing your search or filters.</p>

            <Link href="/exercises" className="text-link">
              View all exercises
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

            {exercises.map(exercise => (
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
                    {exercise.equipment_type}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-[#102555] mb-4">
                  {exercise.name}
                </h3>

                <div className="mb-5">
                  <p className="text-xs muted mb-1">
                    Equipment
                  </p>

                  <p className="text-sm font-medium">
                    {exercise.equipment_name ?? "None specified"}
                  </p>
                </div>

                <div className="mt-auto border-t border-[#e5e9f1] pt-4 flex items-center justify-between">
                  <span className="text-link">
                    View Exercise Details
                  </span>

                  <span className="text-[#1745b5]">→</span>
                </div>
              </Link>
            ))}

          </div>
        )}
      </section>

    </main>
  );
}
