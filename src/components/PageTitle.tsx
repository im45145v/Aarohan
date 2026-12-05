export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-heading">{title}</h1>
      {intro ? <p className="text-text-2 text-tagline mt-2 max-w-2xl">{intro}</p> : null}
    </div>
  );
}
