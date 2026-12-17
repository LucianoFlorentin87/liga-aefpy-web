import {
  FaShieldHalved,
  FaFutbol,
  FaUsers,
  FaCalendarDays,
  FaFlag,
  FaClock,
  FaCircleCheck,
} from "react-icons/fa6";
export function StatCard({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  const Icon =
    label === "Equipos"
      ? FaShieldHalved
      : label.includes("Tarjetas")
        ? FaFlag
        : label === "Goles"
          ? FaFutbol
          : label.includes("pendientes")
            ? FaClock
            : label.includes("jugados")
              ? FaCircleCheck
              : label === "Partidos"
                ? FaCalendarDays
                : FaUsers;
  return (
    <div className="card admin-stat-card p-4">
      <Icon className="stat-symbol" />
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-gray-500)]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold text-[var(--color-navy-900)]">
        {value}
      </p>
    </div>
  );
}
