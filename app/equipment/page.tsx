import Link from "next/link";
import { wilsonNames } from "@/lib/wilson-equipment";

export const instant = false;

import db from "@/lib/db";

type Equipment = {
  id: number;
  name: string;
  type: string;
  description: string | null;
};

export default async function EquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    type?: string;
  }>;
}) {
  const params = await searchParams;
  const search = params.search ?? "";
  const type = params.type ?? "";

  const equipment = db
  .prepare(
    `SELECT *
     FROM equipment
     WHERE name IN (
       SELECT value FROM json_each(?)
     )
       AND name LIKE ?
       AND (? = '' OR LOWER(type) = LOWER(?))
     ORDER BY name`
  )
  .all(
    JSON.stringify(wilsonNames),
    `%${search}%`,
    type,
    type
  ) as Equipment[];

  const categories = db
  .prepare(`
    SELECT DISTINCT LOWER(type) AS type
    FROM equipment
    WHERE name IN (SELECT value FROM json_each(?))
    ORDER BY type
  `)
  .all(JSON.stringify(wilsonNames)) as { type: string }[];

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
            Equipment Library<span className="blue-dot">.</span>
          </h1>

          <p className="muted mt-3">
            Explore the strength machines, free weights,
            and training equipment available at Wilson.
          </p>
        </div>
      </header>

      <section className="card p-6 mb-8">
        <span className="eyebrow">FIND YOUR EQUIPMENT</span>

        <h2 className="text-xl font-semibold mt-2 mb-5">
          Search &amp; Filter
        </h2>

        <form
          action="/equipment"
          method="GET"
          className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_auto] gap-4 items-end"
        >
          <label className="block">
            <span className="block text-sm font-medium mb-2">
              Equipment name
            </span>

            <input
              type="text"
              name="search"
              placeholder="Search equipment..."
              defaultValue={search}
              className={fieldStyle}
            />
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

              {categories.map(category => (
                <option
                  key={category.type}
                  value={category.type}
                >
                  {formatLabel(category.type)}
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

        {(search || type) && (
          <Link
            href="/equipment"
            className="text-link inline-block mt-4"
          >
            Clear all filters
          </Link>
        )}
      </section>

      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              EXPLORE THE WEIGHT ROOM
            </span>

            <h2>
              Equipment Directory ({equipment.length})
            </h2>
          </div>
        </div>

        {equipment.length === 0 ? (
          <div className="empty-state">
            <h3>No equipment found</h3>
            <p>Try changing your search or filters.</p>

            <Link href="/equipment" className="text-link">
              View all equipment
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

            {equipment.map(item => (
              <Link
                key={item.id}
                href={`/equipment/${item.id}`}
                className="card p-6 flex flex-col hover:border-[#7194df] transition-colors"
              >
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="rounded-full bg-[#e8efff] px-3 py-1.5 text-xs font-semibold text-[#1745b5]">
                    {formatLabel(item.type)}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-[#102555] mb-3">
                  {item.name}
                </h3>

                <p className="muted text-sm leading-relaxed mb-5">
                  {item.description || "No description available."}
                </p>

                <div className="mt-auto border-t border-[#e5e9f1] pt-4 flex items-center justify-between">
                  <span className="text-link">
                    View Equipment Details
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
