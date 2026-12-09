/** Watches [data-reveal] inside root, including elements added later. Returns stop(). */
export function watchReveals(root: ParentNode = document) {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    root.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in"));
    return () => {};
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );

  const watch = () => {
    root.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => io.observe(el));
  };
  watch();

  const mo = new MutationObserver(watch);
  const observeTarget = root === document ? document.body : (root as Node);
  mo.observe(observeTarget, { childList: true, subtree: true });

  // If the observer never fires (or script stalls), never leave content hidden.
  const fallback = window.setTimeout(() => {
    root.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => el.classList.add("is-in"));
  }, 2000);

  return () => {
    window.clearTimeout(fallback);
    mo.disconnect();
    io.disconnect();
  };
}
