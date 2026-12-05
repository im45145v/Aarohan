/** Frame for every screen except Home (which owns its full-bleed hero). */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="page">
      {children}
    </main>
  );
}
