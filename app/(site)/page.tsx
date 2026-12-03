import { LuxFemmeCard, LuxHero } from "@/components/lux/home-lux";

/* Home (2026-12-01, Anoir): like Twins but only for women — the hero and ONE "Femme" card, no products here.
   The card opens /femme, where the "Facettes" bar (stone-cut photos: Packs, Montres, Bijoux) shows one category at a time. */
export default function HomePage() {
  return (
    <main className="bg-[#FBF8F3] text-black">
      <LuxHero />
      <LuxFemmeCard img="/femme-card.webp" />{/* Anoir's photo 2026-12-03, fixed (not editable in the admin) */}
    </main>
  );
}
