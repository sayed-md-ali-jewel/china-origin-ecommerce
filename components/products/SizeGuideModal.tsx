"use client";

import { X } from "lucide-react";

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: "men" | "women" | "kids" | string;
  sizeGuide?: string;
  customSizeGuide?: {
    headers: string[];
    rows: string[][];
  };
}

const SIZE_GUIDES: Record<
  string,
  {
    label: string;
    headers: string[];
    rows: string[][];
  }
> = {
  "standard-tops": {
    label: "Standard Tops & Shirts (Inches & CM)",
    headers: ["Size", "Chest / Bust", "Waist", "Hips", "Length"],
    rows: [
      ["XS", '34 - 36" (86-91 cm)', '28 - 30" (71-76 cm)', '35 - 37" (89-94 cm)', '27" (69 cm)'],
      ["S", '36 - 38" (91-96 cm)', '30 - 32" (76-81 cm)', '37 - 39" (94-99 cm)', '28" (71 cm)'],
      ["M", '38 - 40" (96-101 cm)', '32 - 34" (81-86 cm)', '39 - 41" (99-104 cm)', '29" (74 cm)'],
      ["L", '40 - 42" (101-106 cm)', '34 - 36" (86-91 cm)', '41 - 43" (104-109 cm)', '30" (76 cm)'],
      ["XL", '42 - 44" (106-112 cm)', '36 - 38" (91-96 cm)', '43 - 45" (109-114 cm)', '31" (79 cm)'],
    ],
  },
  "oversized-tees": {
    label: "Oversized / Boxy Tees & Hoodies",
    headers: ["Size", "Chest (Relaxed)", "Shoulder", "Sleeve", "Length"],
    rows: [
      ["S", '42" (107 cm)', '20.5" (52 cm)', '8.5" (21.5 cm)', '27.5" (70 cm)'],
      ["M", '44" (112 cm)', '21.5" (54.5 cm)', '9.0" (23 cm)', '28.5" (72.5 cm)'],
      ["L", '46" (117 cm)', '22.5" (57 cm)', '9.5" (24 cm)', '29.5" (75 cm)'],
      ["XL", '49" (124 cm)', '23.5" (60 cm)', '10.0" (25.5 cm)', '30.5" (77.5 cm)'],
    ],
  },
  "bottoms-denim": {
    label: "Bottoms, Trousers & Denim",
    headers: ["Size", "Waist", "Hip", "Inseam", "Leg Opening"],
    rows: [
      ["28 / XS", '28 - 29" (71-74 cm)', '35 - 36" (89-91 cm)', '30" (76 cm)', '14.5" (37 cm)'],
      ["30 / S", '30 - 31" (76-79 cm)', '37 - 38" (94-97 cm)', '31" (79 cm)', '15.0" (38 cm)'],
      ["32 / M", '32 - 33" (81-84 cm)', '39 - 40" (99-102 cm)', '32" (81 cm)', '15.5" (39 cm)'],
      ["34 / L", '34 - 35" (86-89 cm)', '41 - 42" (104-107 cm)', '32" (81 cm)', '16.0" (41 cm)'],
      ["36 / XL", '36 - 37" (91-94 cm)', '43 - 44" (109-112 cm)', '32" (81 cm)', '16.5" (42 cm)'],
    ],
  },
  "womens-tailored": {
    label: "Women's Tailored & Dresses",
    headers: ["Size", "Bust", "Waist", "Hips", "Length"],
    rows: [
      ["XS (0-2)", '32 - 33" (81-84 cm)', '24 - 25" (61-64 cm)', '34 - 35" (86-89 cm)', '35" (89 cm)'],
      ["S (4-6)", '34 - 35" (86-89 cm)', '26 - 27" (66-69 cm)', '36 - 37" (91-94 cm)', '36" (91 cm)'],
      ["M (8-10)", '36 - 37" (91-94 cm)', '28 - 29" (71-74 cm)', '38 - 39" (97-99 cm)', '37" (94 cm)'],
      ["L (12-14)", '38 - 40" (97-102 cm)', '30 - 32" (76-81 cm)', '40 - 42" (102-107 cm)', '38" (97 cm)'],
    ],
  },
  "kids-apparel": {
    label: "Kids Apparel (Ages 4–14)",
    headers: ["Size", "Age", "Height", "Chest", "Waist"],
    rows: [
      ["XS (4-5)", "4 - 5 yrs", '41 - 44" (104-112 cm)', '22 - 23" (56-58 cm)', '21" (53 cm)'],
      ["S (6-7)", "6 - 7 yrs", '45 - 49" (114-124 cm)', '24 - 25" (61-64 cm)', '22" (56 cm)'],
      ["M (8-10)", "8 - 10 yrs", '50 - 54" (127-137 cm)', '26 - 27" (66-69 cm)', '23.5" (60 cm)'],
      ["L (12-14)", "12 - 14 yrs", '55 - 60" (140-152 cm)', '28 - 30" (71-76 cm)', '25" (64 cm)'],
    ],
  },
};

export default function SizeGuideModal({
  isOpen,
  onClose,
  category = "men",
  sizeGuide,
  customSizeGuide,
}: SizeGuideModalProps) {
  if (!isOpen) return null;

  const fallbackKey =
    category === "kids"
      ? "kids-apparel"
      : category === "women"
      ? "womens-tailored"
      : "standard-tops";
  const hasCustom =
    customSizeGuide &&
    Array.isArray(customSizeGuide.headers) &&
    customSizeGuide.headers.length > 0 &&
    Array.isArray(customSizeGuide.rows) &&
    customSizeGuide.rows.length > 0;
  const activeGuide = hasCustom
    ? {
        label: (customSizeGuide as any).name || "Custom Garment Measurements",
        headers: customSizeGuide!.headers,
        rows: customSizeGuide!.rows,
      }
    : SIZE_GUIDES[sizeGuide || fallbackKey] || SIZE_GUIDES["standard-tops"];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="min-h-full flex items-center justify-center p-4">
        <div className="relative bg-white dark:bg-zinc-900 rounded-xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-zinc-200 dark:border-zinc-800">
          <div className="flex justify-between items-center pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <h3 className="text-lg font-serif font-bold text-zinc-900 dark:text-zinc-100">
                Atelier Size Guide & Measurements
              </h3>
              <p className="text-xs text-zinc-500 uppercase tracking-widest mt-0.5">
                {activeGuide.label}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-6 space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold uppercase tracking-wider">
                    {activeGuide.headers.map((h) => (
                      <th key={h} className="p-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-600 dark:text-zinc-400">
                  {activeGuide.rows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`p-3 ${cIdx === 0 ? "font-bold text-zinc-900 dark:text-zinc-100" : ""}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-lg space-y-2 text-xs text-zinc-500">
              <p className="font-semibold text-zinc-700 dark:text-zinc-300">
                How to Measure:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>Chest:</strong> Measure around the fullest part of your chest, keeping the tape horizontal.</li>
                <li><strong>Waist:</strong> Measure around your natural waistline, keeping the tape comfortably loose.</li>
                <li><strong>Hips:</strong> Measure around the fullest part of your hips and rear.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

