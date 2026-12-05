/** Screen title: Anton at the Title size (26px), uppercase. */
export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-title">{title}</h1>
      {intro ? <p className="text-text-2 text-body mt-2 max-w-2xl">{intro}</p> : null}
    </div>
  );
}
