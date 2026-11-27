import { sizeGuide } from "@/lib/products";

export function SizeTable() {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left">
          {["EU", "UK", "US", "Longueur pied (cm)"].map((h) => <th key={h} className="py-2 pr-4 font-semibold">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {sizeGuide.map((r) => (
          <tr key={r.eu} className="border-b last:border-0">
            <td className="py-2 pr-4 font-semibold">{r.eu}</td><td className="pr-4">{r.uk}</td><td className="pr-4">{r.us}</td><td>{r.cm}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
