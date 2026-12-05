/** Screen title: Anton, uppercase, slanted with a transform (never italic). */
export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-5">
      <h1 className="it" style={{ fontSize: 40, lineHeight: 1 }}>
        {title}
      </h1>
      {intro ? <p className="text-fg-2 text-body mt-2 max-w-2xl">{intro}</p> : null}
    </div>
  );
}
