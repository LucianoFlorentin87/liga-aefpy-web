export default function Loading() {
  return (
    <section role="status" className="grid gap-4">
      <strong>Cargando panel…</strong>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-24 rounded-xl bg-indigo-100 motion-safe:animate-pulse"
        />
      ))}
    </section>
  );
}
