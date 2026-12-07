export type ColorFamily =
  | "Neutrals"
  | "Earth tones"
  | "Blues"
  | "Greens"
  | "Reds and pinks"
  | "Yellows and oranges"
  | "Purples";

export interface ColorPreset {
  name: string;
  hex: string;
  family: ColorFamily;
}

export const COLOR_FAMILIES: ColorFamily[] = [
  "Neutrals",
  "Earth tones",
  "Blues",
  "Greens",
  "Reds and pinks",
  "Yellows and oranges",
  "Purples",
];

export const COLOR_PRESETS: ColorPreset[] = [
  // Neutrals (18)
  { name: "White", hex: "#FFFFFF", family: "Neutrals" },
  { name: "Off White", hex: "#F8F5EE", family: "Neutrals" },
  { name: "Ivory", hex: "#FFFFF0", family: "Neutrals" },
  { name: "Cream", hex: "#FFFDD0", family: "Neutrals" },
  { name: "Beige", hex: "#F5F5DC", family: "Neutrals" },
  { name: "Light Grey", hex: "#D3D3D3", family: "Neutrals" },
  { name: "Grey", hex: "#808080", family: "Neutrals" },
  { name: "Charcoal", hex: "#36454F", family: "Neutrals" },
  { name: "Black", hex: "#000000", family: "Neutrals" },
  { name: "Jet Black", hex: "#0A0A0A", family: "Neutrals" },
  { name: "Silver", hex: "#C0C0C0", family: "Neutrals" },
  { name: "Ash Grey", hex: "#B2BEB5", family: "Neutrals" },
  { name: "Heather Grey", hex: "#B6B6B4", family: "Neutrals" },
  { name: "Slate Grey", hex: "#708090", family: "Neutrals" },
  { name: "Stone", hex: "#928E85", family: "Neutrals" },
  { name: "Oatmeal", hex: "#D8CFB8", family: "Neutrals" },
  { name: "Bone", hex: "#E3DAC9", family: "Neutrals" },
  { name: "Champagne", hex: "#F7E7CE", family: "Neutrals" },

  // Earth tones (16)
  { name: "Khaki", hex: "#C3B091", family: "Earth tones" },
  { name: "Sand", hex: "#C2B280", family: "Earth tones" },
  { name: "Camel", hex: "#C19A6B", family: "Earth tones" },
  { name: "Tan", hex: "#D2B48C", family: "Earth tones" },
  { name: "Taupe", hex: "#483C32", family: "Earth tones" },
  { name: "Mushroom", hex: "#B7A99A", family: "Earth tones" },
  { name: "Biscuit", hex: "#E4C9A0", family: "Earth tones" },
  { name: "Nude", hex: "#E3BC9A", family: "Earth tones" },
  { name: "Chocolate", hex: "#5C3317", family: "Earth tones" },
  { name: "Coffee", hex: "#6F4E37", family: "Earth tones" },
  { name: "Mocha", hex: "#967969", family: "Earth tones" },
  { name: "Walnut", hex: "#5E3A2B", family: "Earth tones" },
  { name: "Rust", hex: "#B7410E", family: "Earth tones" },
  { name: "Terracotta", hex: "#E2725B", family: "Earth tones" },
  { name: "Copper", hex: "#B87333", family: "Earth tones" },
  { name: "Burnt Sienna", hex: "#E97451", family: "Earth tones" },

  // Blues (16)
  { name: "Navy Blue", hex: "#0F172A", family: "Blues" },
  { name: "Midnight Blue", hex: "#191970", family: "Blues" },
  { name: "Royal Blue", hex: "#4169E1", family: "Blues" },
  { name: "Cobalt", hex: "#0047AB", family: "Blues" },
  { name: "Sky Blue", hex: "#87CEEB", family: "Blues" },
  { name: "Baby Blue", hex: "#BFD7EA", family: "Blues" },
  { name: "Powder Blue", hex: "#B0E0E6", family: "Blues" },
  { name: "Ice Blue", hex: "#D6ECF3", family: "Blues" },
  { name: "Denim Blue", hex: "#1560BD", family: "Blues" },
  { name: "Steel Blue", hex: "#4682B4", family: "Blues" },
  { name: "Indigo", hex: "#4B0082", family: "Blues" },
  { name: "Teal", hex: "#008080", family: "Blues" },
  { name: "Teal Blue", hex: "#367588", family: "Blues" },
  { name: "Petrol", hex: "#005F6A", family: "Blues" },
  { name: "Turquoise", hex: "#40E0D0", family: "Blues" },
  { name: "Aqua", hex: "#00CED1", family: "Blues" },

  // Greens (15)
  { name: "Olive Green", hex: "#4B5320", family: "Greens" },
  { name: "Dark Olive", hex: "#556B2F", family: "Greens" },
  { name: "Army Green", hex: "#454B1B", family: "Greens" },
  { name: "Forest Green", hex: "#228B22", family: "Greens" },
  { name: "Bottle Green", hex: "#006A4E", family: "Greens" },
  { name: "Hunter Green", hex: "#355E3B", family: "Greens" },
  { name: "Emerald", hex: "#50C878", family: "Greens" },
  { name: "Jade", hex: "#00A86B", family: "Greens" },
  { name: "Pine", hex: "#01796F", family: "Greens" },
  { name: "Moss", hex: "#8A9A5B", family: "Greens" },
  { name: "Sage", hex: "#9CAF88", family: "Greens" },
  { name: "Pistachio", hex: "#93C572", family: "Greens" },
  { name: "Seafoam", hex: "#9FE2BF", family: "Greens" },
  { name: "Mint", hex: "#98FF98", family: "Greens" },
  { name: "Lime", hex: "#BFFF00", family: "Greens" },

  // Reds and pinks (17)
  { name: "Red", hex: "#D62828", family: "Reds and pinks" },
  { name: "Crimson", hex: "#DC143C", family: "Reds and pinks" },
  { name: "Cherry", hex: "#D2042D", family: "Reds and pinks" },
  { name: "Brick Red", hex: "#CB4154", family: "Reds and pinks" },
  { name: "Maroon", hex: "#800000", family: "Reds and pinks" },
  { name: "Burgundy", hex: "#800020", family: "Reds and pinks" },
  { name: "Wine", hex: "#722F37", family: "Reds and pinks" },
  { name: "Oxblood", hex: "#4A0404", family: "Reds and pinks" },
  { name: "Coral", hex: "#FF7F50", family: "Reds and pinks" },
  { name: "Salmon", hex: "#FA8072", family: "Reds and pinks" },
  { name: "Peach", hex: "#FFDAB9", family: "Reds and pinks" },
  { name: "Blush Pink", hex: "#F4C2C2", family: "Reds and pinks" },
  { name: "Baby Pink", hex: "#F8C8DC", family: "Reds and pinks" },
  { name: "Rose", hex: "#E8909C", family: "Reds and pinks" },
  { name: "Dusty Rose", hex: "#C9A0A0", family: "Reds and pinks" },
  { name: "Hot Pink", hex: "#FF69B4", family: "Reds and pinks" },
  { name: "Fuchsia", hex: "#E0218A", family: "Reds and pinks" },

  // Yellows and oranges (9)
  { name: "Lemon", hex: "#FFF44F", family: "Yellows and oranges" },
  { name: "Mustard", hex: "#E1AD01", family: "Yellows and oranges" },
  { name: "Gold", hex: "#D4AF37", family: "Yellows and oranges" },
  { name: "Saffron", hex: "#F4C430", family: "Yellows and oranges" },
  { name: "Amber", hex: "#FFBF00", family: "Yellows and oranges" },
  { name: "Apricot", hex: "#FBCEB1", family: "Yellows and oranges" },
  { name: "Orange", hex: "#FF8C00", family: "Yellows and oranges" },
  { name: "Burnt Orange", hex: "#CC5500", family: "Yellows and oranges" },
  { name: "Pumpkin", hex: "#FF7518", family: "Yellows and oranges" },

  // Purples (10)
  { name: "Lavender", hex: "#E6E6FA", family: "Purples" },
  { name: "Lilac", hex: "#C8A2C8", family: "Purples" },
  { name: "Wisteria", hex: "#C9A0DC", family: "Purples" },
  { name: "Mauve", hex: "#E0B0FF", family: "Purples" },
  { name: "Orchid", hex: "#DA70D6", family: "Purples" },
  { name: "Purple", hex: "#800080", family: "Purples" },
  { name: "Violet", hex: "#8F00FF", family: "Purples" },
  { name: "Plum", hex: "#8E4585", family: "Purples" },
  { name: "Grape", hex: "#6F2DA8", family: "Purples" },
  { name: "Aubergine", hex: "#3B0A45", family: "Purples" },
];

export function findPresetByHex(hex: string): ColorPreset | undefined {
  const target = (hex || "").trim().toLowerCase();
  if (!target) return undefined;
  return COLOR_PRESETS.find((p) => p.hex.toLowerCase() === target);
}
