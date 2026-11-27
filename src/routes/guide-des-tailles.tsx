import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { sizeGuide } from "@/lib/products";
import { SizeTable } from "@/components/site/SizeTable";

export const Route = createFileRoute("/guide-des-tailles")({
  head: () => ({
    meta: [
      { title: "Guide des tailles — Correspondance EU, UK, US, cm | Foulée" },
      { name: "description", content: "Trouvez votre pointure : mesurez votre pied et convertissez EU, UK, US." },
      { property: "og:title", content: "Guide des tailles | Foulée" },
      { property: "og:description", content: "Tableau de correspondance des pointures." },
    ],
  }),
  component: Guide,
});

function Guide() {
  const [cm, setCm] = useState(25.5);
  const match = sizeGuide.find((r) => r.cm >= cm) ?? sizeGuide[sizeGuide.length - 1]!;
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-5xl font-extrabold">Guide des tailles</h1>
      <div className="mt-8 rounded-3xl bg-ink p-8 text-ink-foreground">
        <p className="text-sm opacity-70">Mesurez votre pied du talon au gros orteil</p>
        <div className="mt-4 flex items-center gap-4">
          <input type="range" min={22} max={29.5} step={0.5} value={cm} onChange={(e) => setCm(Number(e.target.value))} className="flex-1 accent-primary" />
          <span className="font-display text-2xl font-bold">{cm} cm</span>
        </div>
        <p className="mt-6 text-lg">Votre pointure : <b className="text-primary">EU {match.eu}</b> · UK {match.uk} · US {match.us}</p>
      </div>
      <div className="mt-10 rounded-3xl bg-card p-6 shadow-soft"><SizeTable /></div>
    </div>
  );
}
