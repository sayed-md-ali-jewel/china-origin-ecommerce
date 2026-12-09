"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/constants";
import { Step1BasicPricing } from "./product-step1/Step1BasicPricing";
import { Step2DescriptionFit } from "./product-step2/Step2DescriptionFit";
import Step3ColorsSizes from "./product-step3/Step3ColorsSizes";
import { Step4VariantsMedia } from "./product-step4/Step4VariantsMedia";
import { Step5B2BPreview } from "./product-step5/Step5B2BPreview";
import { Step6FrequentlyBought } from "./product-step6/Step6FrequentlyBought";
import { PublishConfirmSheet } from "./product-step5/PublishConfirmSheet";
import {
  IProduct,
  IProductColor,
  IProductSize,
  IProductVariant,
  IProductMedia,
  IBulkTierDiscount,
} from "@/types";
import {
  Plus,
  Trash2,
  Layers,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Save,
  ArrowUp,
  ArrowDown,
  Video,
  ShoppingBag,
  Image as ImageIcon,
  Check,
  Star,
  User,
  FileText,
  ListChecks,
  Ruler,
  Palette,
  Percent,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Upload,
  CheckCircle2,
  Tag,
  DollarSign,
  Info,
  Shirt,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface ProductFormProps {
  initialProduct?: Partial<IProduct>;
  isEdit?: boolean;
}

const DEFAULT_COLORS: IProductColor[] = [
  {
    _id: "col-1",
    name: "Jet Black",
    hex: "#111111",
    images: ["https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900"],
    order: 0,
    priceOverride: null,
  },
  {
    _id: "col-2",
    name: "Crisp White",
    hex: "#FFFFFF",
    images: ["https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900"],
    order: 1,
    priceOverride: null,
  },
];

const DEFAULT_SIZES: IProductSize[] = [
  { _id: "sz-1", name: "S", order: 0, priceOverride: null },
  { _id: "sz-2", name: "M", order: 1, priceOverride: null },
  { _id: "sz-3", name: "L", order: 2, priceOverride: null },
  { _id: "sz-4", name: "XL", order: 3, priceOverride: null },
];

const DEFAULT_BULLETS = [
  "100% Ring-Spun Combed Cotton (180 GSM fabric weight)",
  "Pre-shrunk, bio-washed fabric for an ultra-soft hand feel",
  "Reinforced shoulder-to-shoulder neck tape and durable ribbed collar",
  "Double-needle stitching at sleeve cuffs and bottom hem",
];

function getSuggestionsForProductType(productType: string) {
  const t = (productType || "").toLowerCase();
  if (t.includes("pant") || t.includes("jean") || t.includes("trouser")) {
    return {
      overview:
        "Refined everyday trousers crafted from 98% cotton and 2% elastane for subtle flex. Features a tailored mid-rise silhouette and horn-look button closure.",
      fabricChips: [
        "98% Cotton, 2% Elastane Comfort Stretch Twill",
        "12.5 oz Selvedge Denim • 99% Cotton, 1% Lycra",
        "100% Breathable European Linen • Enzyme Washed",
      ],
      fitChips: [
        "Mid-rise slim tapered leg. Model is 6'1\" wearing size 32.",
        "Relaxed straight-leg tailored fit. True to size.",
      ],
      bullets: [
        "YKK heavy-duty brass zipper with horn-look button",
        "Reinforced belt loops & bar-tacked side pockets",
        "Enzyme washed for an ultra-soft, broken-in feel",
        "4-way comfort stretch waistband for all-day movement",
      ],
    };
  }
  if (t.includes("shirt") && !t.includes("t-shirt") && !t.includes("sweat")) {
    return {
      overview:
        "Tailored dress & casual shirt woven from long-staple breathable cotton with a crisp drape, structured collar, and refined single-needle tailoring.",
      fabricChips: [
        "100% Two-Ply Egyptian Cotton Poplin • 130 GSM",
        "100% Pure European Linen • Breathable Weave",
        "100% Cotton Oxford Weave • Soft Garment Wash",
      ],
      fitChips: [
        "Tailored slim fit with curved hem. Model is 6'1\" wearing M.",
        "Classic regular fit with box-pleat back.",
      ],
      bullets: [
        "Structured spread collar with removable stays",
        "Genuine mother-of-pearl buttons",
        "Single-needle side seams for clean durability",
        "Easy-care wrinkle-resistant finish",
      ],
    };
  }
  if (t.includes("hoodie") || t.includes("sweat") || t.includes("jacket")) {
    return {
      overview:
        "Heavyweight outerwear essential built from plush loopback French terry for warmth, structure, and effortless layering across seasons.",
      fabricChips: [
        "380 GSM Heavyweight French Terry • 100% Cotton",
        "320 GSM Brushed Fleece • 80% Cotton, 20% Poly",
        "Water-repellent Nylon Shell with Quilted Lining",
      ],
      fitChips: [
        "Relaxed drop-shoulder boxy fit. Model is 6'1\" wearing L.",
        "Standard layering fit with ribbed cuffs & hem.",
      ],
      bullets: [
        "Double-lined structured hood with flat drawcords",
        "Heavy-gauge 2x2 ribbed cuffs and bottom hem",
        "Reinforced kangaroo pocket with bar-tack stitching",
        "Ultra-soft brushed interior for cold-weather comfort",
      ],
    };
  }
  if (t.includes("dress") || t.includes("kurti") || t.includes("top")) {
    return {
      overview:
        "Effortlessly feminine silhouette crafted from lightweight, breathable natural fibers with fluid drape and refined artisanal finishing.",
      fabricChips: [
        "100% Viscose Georgette • Soft Fluid Drape",
        "100% Combed Cotton Lawn • Breathable Summer Weave",
        "Silk-Blend Crepe • Subtle Matte Sheen",
      ],
      fitChips: [
        "A-line flattering fit. Model is 5'8\" wearing size S.",
        "Relaxed tailored silhouette with adjustable waist tie.",
      ],
      bullets: [
        "Breathable lightweight fabric ideal for all-day wear",
        "Concealed side zipper for a seamless finish",
        "Delicate French-seam interior construction",
        "Colorfast dye, pre-washed to prevent shrinkage",
      ],
    };
  }
  return {
    overview:
      "Refined everyday essential crafted from premium ring-spun combed cotton with subtle stretch for superior comfort and all-day shape retention.",
    fabricChips: [
      "100% Ring-Spun Combed Cotton • 180 GSM Single Jersey",
      "220 GSM Heavyweight Combed Cotton • Bio-Washed",
      "95% Organic Cotton, 5% Elastane Pique",
    ],
    fitChips: [
      "Regular tailored modern fit. Model is 6'1\" wearing size M.",
      "Relaxed boxy fit with slightly dropped shoulders.",
    ],
    bullets: DEFAULT_BULLETS,
  };
}

export default function ProductForm({ initialProduct, isEdit = false }: ProductFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [customLogoInput, setCustomLogoInput] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    styleId?: string;
    brand?: string;
    basePrice?: string;
    description?: string;
  }>({});
  const [discountMode, setDiscountMode] = useState<"direct" | "percentage">("direct");
  const [discountPercentInput, setDiscountPercentInput] = useState<string>("");
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [step3Error, setStep3Error] = useState<{
    section: "colors" | "sizes";
    message: string;
  } | null>(null);
  const [step4Error, setStep4Error] = useState<{
    section: "variants" | "media";
    message: string;
  } | null>(null);
  const [isPublishSheetOpen, setIsPublishSheetOpen] = useState(false);
  const [isPublishSuccess, setIsPublishSuccess] = useState(false);
  const [savedSlug, setSavedSlug] = useState<string | undefined>(initialProduct?.slug);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && !isSubmitting) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, isSubmitting]);

  const STEPS = [
    { id: 1, title: "Basic Info & Pricing", subtitle: "Title, brand, category & MSRP", icon: Shirt },
    { id: 2, title: "Description & Fit", subtitle: "Overview, features & fit guide", icon: FileText },
    { id: 3, title: "Colors & Sizes", subtitle: "Swatches & size options", icon: Palette },
    { id: 4, title: "Variants & Media", subtitle: "SKU stock matrix & gallery", icon: Layers },
    { id: 5, title: "B2B & Preview", subtitle: "Wholesale tiers & preview", icon: Percent },
    { id: 6, title: "Bought Together", subtitle: "Curate companion styles", icon: ShoppingBag },
  ];

  const handleNextStep = () => {
    if (currentStep === 1) {
      const errs: { title?: string; styleId?: string; brand?: string; basePrice?: string } = {};
      if (!formData.title.trim()) errs.title = "Product Title is required";
      if (!formData.styleId.trim()) errs.styleId = "Style ID is required";
      if (!formData.brand.trim()) errs.brand = "Brand Name is required";
      if (!formData.basePrice || Number(formData.basePrice) <= 0) {
        errs.basePrice = "Enter a valid selling price greater than 0";
      } else if (
        formData.purchasePrice &&
        Number(formData.purchasePrice) > 0 &&
        Number(formData.basePrice) < Number(formData.purchasePrice)
      ) {
        errs.basePrice = `Base Retail MSRP cannot be less than Cost Price (৳${Number(
          formData.purchasePrice
        )})`;
      }
      setFieldErrors((prev) => ({ ...prev, ...errs }));
      if (Object.keys(errs).length > 0) {
        toast.error("Please fix the highlighted required fields");
        const firstKey = errs.title
          ? "step1-title"
          : errs.styleId
          ? "step1-styleId"
          : errs.brand
          ? "step1-brand"
          : "step1-basePrice";
        const el = document.getElementById(firstKey);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
        return;
      }
    }
    if (currentStep === 2) {
      if (!formData.description.trim()) {
        setFieldErrors((prev) => ({
          ...prev,
          description: "Garment overview & marketing copy is required",
        }));
        toast.error("Please enter a garment overview before continuing");
        const el = document.getElementById("step2-description");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
        return;
      }
    }
    if (currentStep === 3) {
      setStep3Error(null);
      const validColors = colors.filter((c) => c.name.trim() !== "");
      if (colors.length === 0 || validColors.length !== colors.length) {
        const msg =
          colors.length === 0
            ? "Add at least one product color before continuing."
            : "Every color must have a name.";
        setStep3Error({ section: "colors", message: msg });
        toast.error(msg);
        document
          .getElementById("step3-colors-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const colorNames = colors.map((c) => c.name.trim().toLowerCase());
      if (new Set(colorNames).size !== colorNames.length) {
        const msg = "Duplicate color names found. Each color must have a unique name.";
        setStep3Error({ section: "colors", message: msg });
        toast.error(msg);
        document
          .getElementById("step3-colors-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      const validSizes = sizes.filter((s) => s.name.trim() !== "");
      if (sizes.length === 0 || validSizes.length !== sizes.length) {
        const msg =
          sizes.length === 0
            ? "Add at least one product size before continuing."
            : "Every size must have a label.";
        setStep3Error({ section: "sizes", message: msg });
        toast.error(msg);
        document
          .getElementById("step3-sizes-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const sizeLabels = sizes.map((s) => s.name.trim().toLowerCase());
      if (new Set(sizeLabels).size !== sizeLabels.length) {
        const msg = "Duplicate size labels found. Each size must be unique.";
        setStep3Error({ section: "sizes", message: msg });
        toast.error(msg);
        document
          .getElementById("step3-sizes-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    if (currentStep === 4) {
      setStep4Error(null);
      if (variants.some((v) => (v.stock || 0) < 0)) {
        const msg = "Stock cannot be negative. Please fix negative stock values.";
        setStep4Error({ section: "variants", message: msg });
        toast.error(msg);
        document
          .getElementById("step4-variants-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const skuKeys = variants.map((v) => v.sku.trim().toUpperCase());
      if (new Set(skuKeys).size !== skuKeys.length) {
        const msg = "Duplicate SKUs found. Each variant must have a unique SKU.";
        setStep4Error({ section: "variants", message: msg });
        toast.error(msg);
        document
          .getElementById("step4-variants-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (mediaList.length === 0) {
        const msg = "Please upload or add at least one product image.";
        setStep4Error({ section: "media", message: msg });
        toast.error(msg);
        document
          .getElementById("step4-media-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (!mediaList.some((m) => m.isCover)) {
        const msg = "Please select a Main Cover image.";
        setStep4Error({ section: "media", message: msg });
        toast.error(msg);
        document
          .getElementById("step4-media-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    setCurrentStep((prev) => Math.min(prev + 1, STEPS.length));
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const uploadBrandLogoFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid PNG, JPG, or SVG image file");
      return;
    }

    setIsUploadingLogo(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          setFormData((prev) => ({ ...prev, brandLogo: data.url }));
          setIsDirty(true);
          toast.success("Brand logo uploaded");
          return;
        }
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setFormData((prev) => ({ ...prev, brandLogo: reader.result as string }));
          setIsDirty(true);
          toast.success("Brand logo loaded");
        }
      };
      reader.readAsDataURL(file);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setFormData((prev) => ({ ...prev, brandLogo: reader.result as string }));
          setIsDirty(true);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleBrandLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid PNG, JPG, or SVG image file");
      return;
    }

    setIsUploadingLogo(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          setFormData((prev) => ({ ...prev, brandLogo: data.url }));
          toast.success("Brand logo uploaded");
          return;
        }
      }
      // Fallback to local Data URL if Cloudinary is not configured
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setFormData((prev) => ({ ...prev, brandLogo: reader.result as string }));
          toast.success("Brand logo loaded");
        }
      };
      reader.readAsDataURL(file);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setFormData((prev) => ({ ...prev, brandLogo: reader.result as string }));
          toast.success("Brand logo loaded");
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleDiscountPercentChange = (val: string) => {
    setDiscountPercentInput(val);
    if (val === "") {
      setFormData((prev) => ({ ...prev, salePrice: "" }));
      return;
    }
    const pct = Math.min(99, Math.max(0, Number(val) || 0));
    const base = Number(formData.basePrice) || 0;
    const computed = Math.round(base * (1 - pct / 100) * 100) / 100;
    setFormData((prev) => ({ ...prev, salePrice: computed }));
  };

  const handleColorImageUpload = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          updateColor(idx, "images", [data.url]);
          toast.success("Color image uploaded");
          return;
        }
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          updateColor(idx, "images", [reader.result]);
          toast.success("Color image loaded");
        }
      };
      reader.readAsDataURL(file);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          updateColor(idx, "images", [reader.result]);
          toast.success("Color image loaded");
        }
      };
      reader.readAsDataURL(file);
    } finally {
      e.target.value = "";
    }
  };

  const addPresetColor = (name: string, hex: string) => {
    if (colors.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      toast.info(`${name} is already added`);
      return;
    }
    setColors([
      ...colors,
      {
        _id: `col-${Date.now()}`,
        name,
        hex,
        images: [],
        order: colors.length,
        priceOverride: null,
      },
    ]);
    toast.success(`Added ${name}`);
  };

  const togglePresetSize = (sizeName: string) => {
    const existingIdx = sizes.findIndex(
      (s) => s.name.toLowerCase() === sizeName.toLowerCase()
    );
    if (existingIdx !== -1) {
      if (sizes.length <= 1) {
        toast.error("At least one size is required");
        return;
      }
      setSizes(sizes.filter((_, i) => i !== existingIdx));
    } else {
      setSizes([
        ...sizes,
        {
          _id: `sz-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: sizeName,
          order: sizes.length,
          priceOverride: null,
        },
      ]);
    }
  };

  // Core Form Info
  const [formData, setFormData] = useState<{
    title: string;
    styleId: string;
    brand: string;
    brandLogo: string;
    gender: string;
    category: "men" | "women" | "kids";
    subCategory: string;
    productType: string;
    isActive: boolean;
    basePrice: number;
    salePrice: number | string;
    purchasePrice: number | string;
    description: string;
    fabricSpecs: string;
    fitGuide: string;
    sizeGuide: string;
    tags: string;
    isFeatured: boolean;
    isNewArrival: boolean;
    isBulkAvailable: boolean;
    moq: number;
    sizeSetPacks: string;
  }>({
    title: initialProduct?.title || "",
    styleId: (initialProduct as any)?.styleId || (initialProduct?.slug ? initialProduct.slug.slice(0, 12) : "6400-navy"),
    brand: initialProduct?.brand || "Gildan",
    brandLogo: (initialProduct as any)?.brandLogo || "",
    gender: initialProduct?.category || "men",
    category: (initialProduct?.category as "men" | "women" | "kids") || "men",
    subCategory: initialProduct?.subCategory || "Shirts",
    productType: initialProduct?.subCategory || "Softgoods",
    isActive: (initialProduct as any)?.isActive ?? true,
    basePrice: initialProduct?.basePrice ?? initialProduct?.price ?? 78,
    salePrice:
      initialProduct?.salePrice ??
      (initialProduct?.discountPrice && initialProduct.discountPrice > 0 ? initialProduct.discountPrice : ""),
    purchasePrice: (initialProduct as any)?.purchasePrice ?? "",
    description:
      initialProduct?.description ||
      "Refined everyday apparel crafted from premium combed cotton with subtle stretch for superior comfort and all-day shape retention.",
    fabricSpecs: (initialProduct as any)?.fabricSpecs || "100% Ring Spun Combed Cotton • 180 GSM Single Jersey • Enzyme Washed",
    fitGuide: (initialProduct as any)?.fitGuide || "Regular tailored modern fit. Pre-shrunk fabric to minimize shrinkage after wash. Model is 6'1\" wearing size Medium.",
    sizeGuide: (initialProduct as any)?.sizeGuide || "standard-tops",
    tags: Array.isArray(initialProduct?.tags)
      ? initialProduct.tags.join(", ")
      : (initialProduct?.tags || "tshirt, softgoods, cotton, essentials"),
    isFeatured: initialProduct?.isFeatured || false,
    isNewArrival: initialProduct?.isNewArrival ?? true,
    isBulkAvailable: initialProduct?.isBulkAvailable ?? false,
    moq: initialProduct?.moq || 20,
    sizeSetPacks: initialProduct?.sizeSetPacks || "6 pcs: 1S-2M-2L-1XL pre-pack",
  });

  // Bullet points
  const [bulletPoints, setBulletPoints] = useState<string[]>(() => {
    if ((initialProduct as any)?.bulletPoints && Array.isArray((initialProduct as any).bulletPoints)) {
      return (initialProduct as any).bulletPoints;
    }
    return DEFAULT_BULLETS;
  });

  const [dynamicProductTypes, setDynamicProductTypes] = useState<
    Array<{ _id: string; name: string; slug: string; category: string }>
  >([]);

  useEffect(() => {
    fetch("/api/product-types?activeOnly=true")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.productTypes)) {
          setDynamicProductTypes(data.productTypes);
        }
      })
      .catch(() => {});
  }, []);

  // Dynamic Custom Size Guide State
  const [savedSizeGuides, setSavedSizeGuides] = useState<
    Array<{ _id: string; name: string; slug: string; description?: string; headers: string[]; rows: string[][] }>
  >([]);

  useEffect(() => {
    fetch("/api/size-guides")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setSavedSizeGuides(data);
        }
      })
      .catch(() => {});
  }, []);

  const [customSizeGuide, setCustomSizeGuide] = useState<{
    headers: string[];
    rows: string[][];
  }>(() => {
    const existing = (initialProduct as any)?.customSizeGuide;
    if (existing?.headers?.length && existing?.rows?.length) {
      return existing;
    }
    return {
      headers: ["Size", "Chest", "Waist", "Length"],
      rows: [
        ["S", '36 - 38"', '30 - 32"', '28"'],
        ["M", '38 - 40"', '32 - 34"', '29"'],
        ["L", '40 - 42"', '34 - 36"', '30"'],
      ],
    };
  });

  const addCustomSizeColumn = () => {
    setCustomSizeGuide((prev) => ({
      headers: [...prev.headers, `Measure ${prev.headers.length}`],
      rows: prev.rows.map((r) => [...r, ""]),
    }));
  };

  const removeCustomSizeColumn = (colIdx: number) => {
    if (customSizeGuide.headers.length <= 2) {
      toast.error("At least 2 columns are required");
      return;
    }
    setCustomSizeGuide((prev) => ({
      headers: prev.headers.filter((_, i) => i !== colIdx),
      rows: prev.rows.map((r) => r.filter((_, i) => i !== colIdx)),
    }));
  };

  const updateCustomSizeHeader = (colIdx: number, val: string) => {
    setCustomSizeGuide((prev) => ({
      ...prev,
      headers: prev.headers.map((h, i) => (i === colIdx ? val : h)),
    }));
  };

  const addCustomSizeRow = () => {
    setCustomSizeGuide((prev) => ({
      ...prev,
      rows: [...prev.rows, prev.headers.map((_, i) => (i === 0 ? "XL" : ""))],
    }));
  };

  const removeCustomSizeRow = (rowIdx: number) => {
    if (customSizeGuide.rows.length <= 1) {
      toast.error("At least 1 row is required");
      return;
    }
    setCustomSizeGuide((prev) => ({
      ...prev,
      rows: prev.rows.filter((_, i) => i !== rowIdx),
    }));
  };

  const updateCustomSizeCell = (rowIdx: number, colIdx: number, val: string) => {
    setCustomSizeGuide((prev) => ({
      ...prev,
      rows: prev.rows.map((r, rI) =>
        rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? val : c)) : r
      ),
    }));
  };

  // Colors State
  const [colors, setColors] = useState<IProductColor[]>(() => {
    if (initialProduct?.colors && initialProduct.colors.length > 0) {
      return initialProduct.colors.map((c, i) => {
        if (typeof c === "string") {
          return {
            _id: `col-${i}-${Date.now()}`,
            name: c,
            hex: "#111111",
            images: initialProduct.images ? [initialProduct.images[i % initialProduct.images.length]] : [],
            order: i,
            priceOverride: null,
          };
        }
        return {
          ...c,
          _id: c._id || `col-${i}-${Date.now()}`,
          order: c.order ?? i,
        };
      });
    }
    return DEFAULT_COLORS;
  });

  // Sizes State
  const [sizes, setSizes] = useState<IProductSize[]>(() => {
    if (initialProduct?.sizes && initialProduct.sizes.length > 0) {
      return initialProduct.sizes.map((s, i) => {
        if (typeof s === "string") {
          return {
            _id: `sz-${i}-${Date.now()}`,
            name: s,
            order: i,
            priceOverride: null,
          };
        }
        return {
          ...s,
          _id: s._id || `sz-${i}-${Date.now()}`,
          order: s.order ?? i,
        };
      });
    }
    return DEFAULT_SIZES;
  });

  // Variants Matrix State
  const [variants, setVariants] = useState<IProductVariant[]>(() => {
    if (initialProduct?.variants && initialProduct.variants.length > 0) {
      return initialProduct.variants;
    }
    return [];
  });

  const [frequentlyBoughtTogether, setFrequentlyBoughtTogether] = useState<string[]>(() => {
    const raw = (initialProduct as any)?.frequentlyBoughtTogether;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item: any) => (typeof item === "string" ? item : item?._id || String(item || "")))
      .filter(Boolean);
  });
  const [fbtDiscountPercent, setFbtDiscountPercent] = useState<number>(() =>
    Number((initialProduct as any)?.fbtDiscountPercent || 0)
  );

  // Media Gallery State
  const [mediaList, setMediaList] = useState<IProductMedia[]>(() => {
    if (initialProduct?.media && initialProduct.media.length > 0) {
      return initialProduct.media;
    }
    if (initialProduct?.images && initialProduct.images.length > 0) {
      return initialProduct.images.map((img, i) => ({
        _id: `med-${i}`,
        type: "image",
        url: img,
        provider: "upload",
        poster: img,
        order: i,
        isCover: i === 0,
      }));
    }
    return [
      {
        _id: "med-1",
        type: "image",
        url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900",
        provider: "upload",
        poster: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900",
        order: 0,
        isCover: true,
      },
      {
        _id: "med-2",
        type: "image",
        url: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900",
        provider: "upload",
        poster: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=900",
        order: 1,
        isCover: false,
      },
    ];
  });

  // Bulk Discount Tiers State
  const [bulkTiers, setBulkTiers] = useState<IBulkTierDiscount[]>(() => {
    if (initialProduct?.bulkTiers && initialProduct.bulkTiers.length > 0) {
      return initialProduct.bulkTiers;
    }
    return [
      { minQty: 10, discountPercent: 5 },
      { minQty: 50, discountPercent: 12 },
      { minQty: 100, discountPercent: 20 },
    ];
  });

  // Bulk Edit inputs
  const [bulkPriceInput, setBulkPriceInput] = useState<string>("");
  const [bulkStockInput, setBulkStockInput] = useState<string>("");
  const [selectedColorForBulk, setSelectedColorForBulk] = useState<string>("");
  const [excludedVariantKeys, setExcludedVariantKeys] = useState<Set<string>>(() => {
    const excluded = new Set<string>();
    if (initialProduct?.variants && initialProduct.variants.length > 0) {
      const existingPairs = new Set(
        initialProduct.variants.map((v) => `${v.colorId}_${v.size}`)
      );
      colors.forEach((col) => {
        const colId = col._id || col.name;
        sizes.forEach((sz) => {
          const key = `${colId}_${sz.name}`;
          if (!existingPairs.has(key) && !existingPairs.has(`${col.name}_${sz.name}`)) {
            excluded.add(key);
          }
        });
      });
    }
    return excluded;
  });

  // Auto-generate variants whenever colors, sizes, or title change
  useEffect(() => {
    setVariants((prevVariants) => {
      const prevMap = new Map<string, IProductVariant>();
      prevVariants.forEach((v) => {
        prevMap.set(`${v.colorId}_${v.size}`, v);
      });

      const nextVariants: IProductVariant[] = [];
      const slugPrefix = (formData.styleId || formData.title || "PRD")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 8) || "PRD";

      colors.forEach((col) => {
        sizes.forEach((sz) => {
          const colIdentifier = col._id || col.name;
          const key = `${colIdentifier}_${sz.name}`;
          if (excludedVariantKeys.has(key)) return;
          const existing = prevMap.get(key);

          if (existing) {
            nextVariants.push(existing);
          } else {
            const colCode = col.name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "COL";
            const szCode = sz.name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
            nextVariants.push({
              _id: `var-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              sku: `${slugPrefix}-${colCode}-${szCode}`,
              colorId: colIdentifier,
              size: sz.name,
              priceOverride: null,
              stock: 25,
            });
          }
        });
      });

      return nextVariants;
    });
  }, [colors, sizes, formData.title, formData.styleId]);

  const handleMediaFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploadingMedia(true);
    setIsDirty(true);
    try {
      const uploadedItems: any[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        let url = "";
        try {
          const body = new FormData();
          body.append("file", file);
          const res = await fetch("/api/upload", { method: "POST", body });
          if (res.ok) {
            const data = await res.json();
            if (data.url) url = data.url;
          }
        } catch {
          // fallback below
        }
        if (!url) {
          url = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
            reader.readAsDataURL(file);
          });
        }
        if (url) {
          uploadedItems.push({
            _id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: "image",
            url,
            provider: "upload",
            poster: url,
            order: mediaList.length + uploadedItems.length,
            isCover: mediaList.length === 0 && uploadedItems.length === 0,
          });
        }
      }
      if (uploadedItems.length > 0) {
        setMediaList((prev) => [...prev, ...uploadedItems]);
        toast.success(`Added ${uploadedItems.length} image(s)`);
      }
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const moveMedia = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= mediaList.length) return;
    const reordered = [...mediaList];
    const temp = reordered[idx];
    reordered[idx] = reordered[targetIdx];
    reordered[targetIdx] = temp;
    reordered.forEach((m, i) => (m.order = i));
    setMediaList(reordered);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setIsDirty(true);
    const { name, value, type } = e.target;
    if (name === "title" || name === "basePrice") {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (type === "checkbox") {
      setFormData({ ...formData, [name]: (e.target as HTMLInputElement).checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  // Color management
  const addColor = () => {
    const newOrder = colors.length;
    setColors([
      ...colors,
      {
        _id: `col-${Date.now()}`,
        name: `Color ${newOrder + 1}`,
        hex: "#3B82F6",
        images: [],
        order: newOrder,
        priceOverride: null,
      },
    ]);
    toast.success("Added new color swatch");
  };

  const removeColor = (idx: number) => {
    if (colors.length <= 1) {
      toast.error("At least one color is required");
      return;
    }
    setColors(colors.filter((_, i) => i !== idx));
  };

  const updateColor = (idx: number, field: keyof IProductColor, val: any) => {
    setColors(colors.map((c, i) => (i === idx ? { ...c, [field]: val } : c)));
  };

  const moveColor = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= colors.length) return;
    const reordered = [...colors];
    const temp = reordered[idx];
    reordered[idx] = reordered[targetIdx];
    reordered[targetIdx] = temp;
    reordered.forEach((c, i) => (c.order = i));
    setColors(reordered);
  };

  // Size management
  const addSize = () => {
    const newOrder = sizes.length;
    setSizes([
      ...sizes,
      {
        _id: `sz-${Date.now()}`,
        name: `Size-${newOrder + 1}`,
        order: newOrder,
        priceOverride: null,
      },
    ]);
  };

  const removeSize = (idx: number) => {
    if (sizes.length <= 1) {
      toast.error("At least one size is required");
      return;
    }
    setSizes(sizes.filter((_, i) => i !== idx));
  };

  const updateSize = (idx: number, field: keyof IProductSize, val: any) => {
    setSizes(sizes.map((s, i) => (i === idx ? { ...s, [field]: val } : s)));
  };

  const moveSize = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sizes.length) return;
    const reordered = [...sizes];
    const temp = reordered[idx];
    reordered[idx] = reordered[targetIdx];
    reordered[targetIdx] = temp;
    reordered.forEach((s, i) => (s.order = i));
    setSizes(reordered);
  };

  // Variant table updates
  const updateVariant = (sku: string, field: "priceOverride" | "stock" | "sku", val: any) => {
    setVariants((prev) =>
      prev.map((v) => (v.sku === sku ? { ...v, [field]: val } : v))
    );
  };

  const applyToAllVariants = (field: "priceOverride" | "stock", val: number | null) => {
    setVariants((prev) => prev.map((v) => ({ ...v, [field]: val })));
    toast.success(`Applied ${field} to all ${variants.length} variants`);
  };

  const applyToColorVariants = (
    colorId: string,
    field: "priceOverride" | "stock",
    val: number | null
  ) => {
    if (!colorId) {
      toast.error("Please choose a color");
      return;
    }
    setVariants((prev) =>
      prev.map((v) => (v.colorId === colorId ? { ...v, [field]: val } : v))
    );
    toast.success(`Applied ${field} to ${colorId} variants`);
  };

  // Media management
  const addMedia = () => {
    setMediaList([
      ...mediaList,
      {
        _id: `med-${Date.now()}`,
        type: "image",
        url: "",
        provider: "upload",
        poster: "",
        order: mediaList.length,
        isCover: mediaList.length === 0,
      },
    ]);
  };

  const updateMedia = (idx: number, field: keyof IProductMedia, val: any) => {
    setMediaList((prev) =>
      prev.map((m, i) => {
        if (field === "isCover" && val === true) {
          return { ...m, isCover: i === idx };
        }
        return i === idx ? { ...m, [field]: val } : m;
      })
    );
  };

  const removeMedia = (idx: number) => {
    setMediaList(mediaList.filter((_, i) => i !== idx));
  };

  // Bulk tier management
  const addBulkTier = () => {
    const lastTier = bulkTiers[bulkTiers.length - 1];
    const nextMin = lastTier ? lastTier.minQty + 50 : 20;
    const nextDiscount = lastTier ? Math.min(lastTier.discountPercent + 5, 50) : 10;
    setBulkTiers([...bulkTiers, { minQty: nextMin, discountPercent: nextDiscount }]);
  };

  const updateBulkTier = (idx: number, field: keyof IBulkTierDiscount, val: number) => {
    setBulkTiers(
      bulkTiers.map((t, i) => (i === idx ? { ...t, [field]: val } : t))
    );
  };

  const removeBulkTier = (idx: number) => {
    setBulkTiers(bulkTiers.filter((_, i) => i !== idx));
  };

  // Bullet point management
  const addBulletPoint = () => {
    setBulletPoints([...bulletPoints, "New key feature or specification..."]);
  };

  const updateBulletPoint = (index: number, val: string) => {
    const updated = [...bulletPoints];
    updated[index] = val;
    setBulletPoints(updated);
  };

  const removeBulletPoint = (index: number) => {
    setBulletPoints(bulletPoints.filter((_, i) => i !== index));
  };

  // Save submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error("Product Title is required");
      return;
    }
    if (!formData.basePrice || Number(formData.basePrice) <= 0) {
      toast.error("Valid Base Price is required");
      return;
    }
    if (
      formData.purchasePrice &&
      Number(formData.purchasePrice) > 0 &&
      Number(formData.basePrice) < Number(formData.purchasePrice)
    ) {
      toast.error(
        `Base Retail MSRP cannot be less than Cost Price (৳${Number(formData.purchasePrice)})`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const images: string[] = [];
      mediaList.forEach((m) => {
        if (m.url && !images.includes(m.url)) images.push(m.url);
      });
      colors.forEach((c) => {
        if (c.images) {
          c.images.forEach((img) => {
            if (img && !images.includes(img)) images.push(img);
          });
        }
      });

      const effectiveCategory =
        formData.gender === "kids" ? "kids" : (formData.category || "men");

      const isValidObjectId = (id?: string) => !!id && /^[0-9a-fA-F]{24}$/.test(id);

      const sanitizedVariants = variants.map(({ _id, ...rest }) =>
        isValidObjectId(_id) ? { _id, ...rest } : rest
      );

      const sanitizedMedia = mediaList
        .filter((m) => !!m.url)
        .map(({ _id, ...rest }) => (isValidObjectId(_id) ? { _id, ...rest } : rest));

      const payload = {
        title: formData.title,
        styleId: formData.styleId,
        brand: formData.brand,
        brandLogo: formData.brandLogo,
        category: effectiveCategory,
        subCategory: formData.subCategory || formData.productType || "Shirts",
        price: Number(formData.basePrice),
        basePrice: Number(formData.basePrice),
        salePrice: formData.salePrice ? Number(formData.salePrice) : null,
        purchasePrice: formData.purchasePrice ? Number(formData.purchasePrice) : 0,
        discountPrice: formData.salePrice ? Number(formData.salePrice) : 0,
        description: formData.description,
        fabricSpecs: formData.fabricSpecs,
        fitGuide: formData.fitGuide,
        sizeGuide: formData.sizeGuide,
        customSizeGuide: formData.sizeGuide === "custom" ? customSizeGuide : undefined,
        isActive: formData.isActive,
        bulletPoints: bulletPoints.filter(Boolean),
        images: images.length > 0 ? images : ["https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900"],
        colors,
        sizes,
        variants: sanitizedVariants,
        media: sanitizedMedia,
        tags: formData.tags.split(",").map((t) => t.trim()).filter(Boolean),
        isFeatured: formData.isFeatured,
        isNewArrival: formData.isNewArrival,
        isBulkAvailable: formData.isBulkAvailable,
        moq: Number(formData.moq) || 1,
        sizeSetPacks: formData.sizeSetPacks,
        bulkTiers: formData.isBulkAvailable ? bulkTiers : [],
        frequentlyBoughtTogether,
        fbtDiscountPercent,
      };

      const url = isEdit && initialProduct?._id
        ? `/api/products/${initialProduct._id}`
        : "/api/products";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save product");

      toast.success(isEdit ? "Apparel style updated successfully!" : "Product published successfully!");
      setIsDirty(false);
      const returnedSlug = data?.slug || data?.product?.slug;
      if (returnedSlug) setSavedSlug(returnedSlug);
      if (isPublishSheetOpen) {
        setIsPublishSuccess(true);
      } else {
        router.push("/admin/products");
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to save product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeCategoryObj = CATEGORIES.find(
    (c) => c.slug === (formData.gender === "kids" ? "kids" : formData.category)
  );

  const baseNum = Number(formData.basePrice) || 0;
  const saleNum =
    formData.salePrice !== "" && formData.salePrice !== null && formData.salePrice !== undefined
      ? Number(formData.salePrice)
      : null;
  const discountPercentage =
    saleNum !== null && baseNum > 0 && saleNum < baseNum
      ? Math.round(((baseNum - saleNum) / baseNum) * 100)
      : null;

  const isStep1Complete = Boolean(
    formData.title.trim() &&
      formData.styleId.trim() &&
      formData.brand.trim() &&
      formData.basePrice &&
      Number(formData.basePrice) > 0 &&
      !(
        formData.purchasePrice &&
        Number(formData.purchasePrice) > 0 &&
        Number(formData.basePrice) < Number(formData.purchasePrice)
      )
  );
  const isStep2Complete = Boolean(formData.description.trim());
  const isStep3Complete = Boolean(
    colors.length > 0 &&
      colors.every((c) => c.name.trim() !== "") &&
      new Set(colors.map((c) => c.name.trim().toLowerCase())).size === colors.length &&
      sizes.length > 0 &&
      sizes.every((s) => s.name.trim() !== "") &&
      new Set(sizes.map((s) => s.name.trim().toLowerCase())).size === sizes.length
  );
  const isStep4Complete = Boolean(
    !variants.some((v) => (v.stock || 0) < 0) &&
      new Set(variants.map((v) => v.sku.trim().toUpperCase())).size === variants.length &&
      mediaList.length > 0 &&
      mediaList.some((m) => m.isCover)
  );
  const isStep5Complete =
    isStep1Complete && isStep2Complete && isStep3Complete && isStep4Complete;

  const stepCompletion: Record<number, boolean> = {
    1: isStep1Complete,
    2: isStep2Complete,
    3: isStep3Complete,
    4: isStep4Complete,
    5: isStep5Complete,
    6: true,
  };
  const completedStepsCount = Object.values(stepCompletion).filter(Boolean).length;

  return (
    <div className="min-h-full flex flex-col justify-between relative bg-slate-50 dark:bg-zinc-950 font-sans antialiased text-slate-700 dark:text-zinc-200">
      <div className="w-full px-4 sm:px-5 pt-4 pb-24 space-y-4">
        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-zinc-800">
          <div>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 mb-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Products</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold text-slate-900 dark:text-zinc-50 tracking-tight leading-tight">
                {isEdit ? "Edit Apparel Style & Variants" : "Create New Apparel Style & Variants"}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] text-[11px] font-medium ${
                  formData.isActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : "bg-slate-200/70 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${formData.isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                {formData.isActive ? "Active in Catalog" : "Inactive / Draft"}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] text-[11px] font-medium ${
                  isDirty
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {isDirty ? "Unsaved changes" : "Saved just now"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/products"
              className="inline-flex items-center justify-center h-9 px-4 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors shadow-none"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shadow-none disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{isEdit ? "Save Changes" : "Create Product"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Two-Column Step Navigation + Form Body */}
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Left Vertical Step Navigation Card */}
          <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-6 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-2xl p-4 space-y-4 shadow-xs">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-100">
                    Product Configuration
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    Step navigation
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    completedStepsCount === STEPS.length
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                      : "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800"
                  }`}
                >
                  {completedStepsCount}/{STEPS.length} Ready
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${(completedStepsCount / STEPS.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
              {STEPS.map((step) => {
                const Icon = step.icon;
                const isCurrent = currentStep === step.id;
                const isCompleted = Boolean(stepCompletion[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setCurrentStep(step.id)}
                    className={`w-full group flex items-center justify-between gap-2.5 p-2.5 rounded-xl border text-left transition-all duration-150 ${
                      isCurrent
                        ? "border-indigo-400/90 bg-indigo-50/75 dark:border-indigo-500 dark:bg-indigo-950/40 shadow-xs"
                        : isCompleted
                        ? "border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/25 dark:bg-emerald-950/10 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
                        : "border-transparent hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isCurrent
                            ? "bg-indigo-600 text-white shadow-xs"
                            : isCompleted
                            ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 group-hover:bg-slate-200/70 dark:group-hover:bg-zinc-700"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              isCurrent
                                ? "text-indigo-600 dark:text-indigo-400"
                                : isCompleted
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-400 dark:text-zinc-500"
                            }`}
                          >
                            Step {step.id}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                          {step.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                          {step.subtitle}
                        </div>
                      </div>
                    </div>

                    {isCompleted ? (
                      <span
                        title="All required fields complete"
                        className="w-5 h-5 rounded-full bg-emerald-500 text-white inline-flex items-center justify-center shrink-0 shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    ) : (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isCurrent
                            ? "bg-indigo-500"
                            : "bg-slate-200 dark:bg-zinc-700"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-[11px]">
              {isStep5Complete ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  All required data complete
                </span>
              ) : (
                <span className="text-slate-400 dark:text-zinc-500">
                  Fill required fields to tick steps
                </span>
              )}
            </div>
          </aside>

          <form onSubmit={handleSubmit} className="flex-1 min-w-0 w-full space-y-4">
          {/* ============================================================== */}
          {/* STEP 1: BASIC INFORMATION & PRICING                            */}
          {/* ============================================================== */}
          {currentStep === 1 && (
            <Step1BasicPricing
              productId={initialProduct?._id}
              formData={{
                title: formData.title,
                styleId: formData.styleId,
                brand: formData.brand,
                brandLogo: formData.brandLogo,
                gender: formData.gender,
                category: formData.category,
                subCategory: formData.subCategory,
                tags: formData.tags,
                isActive: formData.isActive,
                isFeatured: formData.isFeatured,
                isNewArrival: formData.isNewArrival,
                basePrice: formData.basePrice,
                salePrice: formData.salePrice,
                purchasePrice: formData.purchasePrice,
              }}
              onFieldChange={(field, value) => {
                setFormData((prev) => ({ ...prev, [field]: value }));
                setIsDirty(true);
                if (fieldErrors[field as keyof typeof fieldErrors]) {
                  setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
                }
              }}
              onLogoFileUpload={uploadBrandLogoFile}
              isUploadingLogo={isUploadingLogo}
              discountMode={discountMode}
              discountPercentInput={discountPercentInput}
              onDiscountModeChange={(mode) => {
                setDiscountMode(mode);
                if (mode === "percentage" && discountPercentage !== null) {
                  setDiscountPercentInput(String(discountPercentage));
                }
              }}
              onDiscountPercentChange={handleDiscountPercentChange}
              subCategoryOptions={(() => {
                const targetCat =
                  formData.gender === "kids" ? "kids" : formData.category;
                const fromDb = dynamicProductTypes
                  .filter(
                    (pt) => pt.category === "all" || pt.category === targetCat
                  )
                  .map((pt) => pt.name);
                const fallback =
                  fromDb.length > 0
                    ? fromDb
                    : [
                        "Softgoods",
                        "Shirts",
                        "T-Shirts",
                        "Polos",
                        "Pants",
                        "Jeans",
                        "Hoodies & Sweatshirts",
                        "Jackets",
                        "Dresses",
                        "Accessories",
                        ...(activeCategoryObj?.subCategories || []),
                      ];
                return Array.from(
                  new Set([
                    ...fallback,
                    ...(initialProduct?.subCategory
                      ? [initialProduct.subCategory]
                      : []),
                  ])
                );
              })()}
              fieldErrors={fieldErrors}
              onBlurValidate={(field) => {
                if (field === "title" && !formData.title.trim()) {
                  setFieldErrors((p) => ({ ...p, title: "Product Title is required" }));
                } else if (field === "styleId" && !formData.styleId.trim()) {
                  setFieldErrors((p) => ({ ...p, styleId: "Style ID is required" }));
                } else if (field === "brand" && !formData.brand.trim()) {
                  setFieldErrors((p) => ({ ...p, brand: "Brand Name is required" }));
                } else if (field === "basePrice") {
                  if (!formData.basePrice || Number(formData.basePrice) <= 0) {
                    setFieldErrors((p) => ({
                      ...p,
                      basePrice: "Enter a valid selling price greater than 0",
                    }));
                  } else if (
                    formData.purchasePrice &&
                    Number(formData.purchasePrice) > 0 &&
                    Number(formData.basePrice) < Number(formData.purchasePrice)
                  ) {
                    setFieldErrors((p) => ({
                      ...p,
                      basePrice: `Base Retail MSRP cannot be less than Cost Price (৳${Number(
                        formData.purchasePrice
                      )})`,
                    }));
                  }
                }
              }}
            />
          )}

          {/* ============================================================== */}
          {/* STEP 2: DESCRIPTION, FEATURES & FIT GUIDE                      */}
          {/* ============================================================== */}
          {currentStep === 2 && (
            <Step2DescriptionFit
              formData={{
                title: formData.title,
                brand: formData.brand,
                subCategory: formData.subCategory,
                description: formData.description,
                fabricSpecs: formData.fabricSpecs,
                fitGuide: formData.fitGuide,
                sizeGuide: formData.sizeGuide,
              }}
              onFieldChange={(field, value) => {
                setFormData((prev) => ({ ...prev, [field]: value }));
                setIsDirty(true);
              }}
              bulletPoints={bulletPoints}
              onBulletsChange={(next) => {
                setBulletPoints(next);
                setIsDirty(true);
              }}
              savedSizeGuides={savedSizeGuides}
              customSizeGuide={customSizeGuide}
              onAddCustomColumn={addCustomSizeColumn}
              onRemoveCustomColumn={removeCustomSizeColumn}
              onUpdateCustomHeader={updateCustomSizeHeader}
              onAddCustomRow={addCustomSizeRow}
              onRemoveCustomRow={removeCustomSizeRow}
              onUpdateCustomCell={updateCustomSizeCell}
              typeSuggestions={getSuggestionsForProductType(formData.subCategory)}
              descriptionError={fieldErrors.description}
              onClearDescriptionError={() =>
                setFieldErrors((prev) => ({ ...prev, description: undefined }))
              }
            />
          )}

          {/* ============================================================== */}
          {/* STEP 3: PER-PRODUCT COLORS & SIZES                             */}
          {/* ============================================================== */}
          {currentStep === 3 && (
            <Step3ColorsSizes
              colors={colors}
              setColors={setColors}
              sizes={sizes}
              setSizes={setSizes}
              variants={variants}
              setVariants={setVariants}
              excludedVariantKeys={excludedVariantKeys}
              setExcludedVariantKeys={setExcludedVariantKeys}
              formData={formData}
              markDirty={() => {
                setIsDirty(true);
                setStep3Error(null);
              }}
              validationError={step3Error}
            />
          )}

          {/* ============================================================== */}
          {/* STEP 4: VARIANT MATRIX & MEDIA GALLERY                         */}
          {/* ============================================================== */}
          {currentStep === 4 && (
            <Step4VariantsMedia
              colors={colors}
              sizes={sizes}
              variants={variants}
              setVariants={setVariants}
              mediaList={mediaList}
              setMediaList={setMediaList}
              formData={formData}
              markDirty={() => {
                setIsDirty(true);
                setStep4Error(null);
              }}
              validationError={step4Error}
            />
          )}

          {/* ============================================================== */}
          {/* STEP 5: B2B BULK DISCOUNTS, MOQ & PUBLISH REVIEW               */}
          {/* ============================================================== */}
          {currentStep === 5 && (() => {
            const changes: string[] = [];
            if (initialProduct) {
              if (formData.title !== (initialProduct.title || "")) {
                changes.push(`Title updated to "${formData.title}"`);
              }
              const initPrice = initialProduct.salePrice || initialProduct.basePrice || initialProduct.price;
              const currPrice = Number(formData.salePrice || formData.basePrice || 0);
              if (initPrice && currPrice && Number(initPrice) !== currPrice) {
                changes.push(`Selling price changed: ৳${initPrice} -> ৳${currPrice}`);
              }
              if (colors.length !== (initialProduct.colors?.length || 0)) {
                changes.push(`Colors count: ${initialProduct.colors?.length || 0} -> ${colors.length}`);
              }
              if (sizes.length !== (initialProduct.sizes?.length || 0)) {
                changes.push(`Sizes count: ${initialProduct.sizes?.length || 0} -> ${sizes.length}`);
              }
              if (variants.length !== (initialProduct.variants?.length || 0)) {
                changes.push(`SKU variants: ${variants.length} active`);
              }
              if (mediaList.length !== (initialProduct.media?.length || 0)) {
                changes.push(`Media items: ${mediaList.length}`);
              }
              if (isDirty && changes.length === 0) {
                changes.push("Stock, pricing, or description details updated");
              }
            } else if (isDirty) {
              changes.push(`New style "${formData.title || "Untitled"}" with ${colors.length} colors, ${sizes.length} sizes`);
            }

            return (
              <>
                <Step5B2BPreview
                  initialProduct={initialProduct}
                  formData={formData}
                  setFormDataField={(field, value) =>
                    setFormData((prev) => ({ ...prev, [field]: value }))
                  }
                  bullets={bulletPoints}
                  colors={colors}
                  sizes={sizes}
                  variants={variants}
                  mediaList={mediaList}
                  bulkTiers={bulkTiers}
                  setBulkTiers={setBulkTiers}
                  onJumpToStep={(step) => setCurrentStep(step)}
                  markDirty={() => setIsDirty(true)}
                  sessionChanges={changes}
                />
              </>
            );
          })()}

          {currentStep === 6 && (
            <Step6FrequentlyBought
              currentProductId={initialProduct?._id}
              selectedIds={frequentlyBoughtTogether}
              onChange={(ids) => {
                setFrequentlyBoughtTogether(ids);
                setIsDirty(true);
              }}
              discountPercent={fbtDiscountPercent}
              onChangeDiscount={(pct) => {
                setFbtDiscountPercent(pct);
                setIsDirty(true);
              }}
            />
          )}

          <PublishConfirmSheet
            open={isPublishSheetOpen}
            isEdit={isEdit}
            isSubmitting={isSubmitting}
            isSuccess={isPublishSuccess}
            productTitle={formData.title}
            productSlug={savedSlug}
            isActive={formData.isActive}
            onToggleActive={(next) => {
              setFormData((prev) => ({ ...prev, isActive: next }));
              setIsDirty(true);
            }}
            changes={[
              `${isEdit ? "Updated" : "New"} style "${formData.title || "Untitled"}" with ${colors.length} colors, ${sizes.length} sizes`,
            ]}
            onClose={() => {
              setIsPublishSheetOpen(false);
              setIsPublishSuccess(false);
            }}
            onConfirmPublish={() =>
              handleSubmit({ preventDefault: () => {} } as React.FormEvent)
            }
          />
          </form>
        </div>
      </div>

      {/* ============================================================== */}
      {/* STICKY BOTTOM STEP NAVIGATION & SAVE BAR                       */}
      {/* ============================================================== */}
      <div className="sticky bottom-3 z-30 mt-5">
        <div className="w-full rounded-xl border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 flex items-center justify-between gap-3">
          <div className="hidden md:flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate max-w-[220px]">
              {formData.title || "Untitled Garment Style"}
            </span>
            <span className="h-3.5 w-px bg-slate-200 dark:bg-zinc-700 shrink-0" />
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                {colors.length} Colors
              </span>
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                {sizes.length} Sizes
              </span>
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                {variants.length} SKUs
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 md:mr-2">
              Step {currentStep} of {STEPS.length}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={currentStep === 1}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              {currentStep < STEPS.length ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  <span>Next: {STEPS[currentStep].title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsPublishSuccess(false);
                    setIsPublishSheetOpen(true);
                  }}
                  disabled={isSubmitting || !formData.title.trim() || !formData.basePrice}
                  title={
                    !formData.title.trim() || !formData.basePrice
                      ? "Complete required title and base price before publishing"
                      : undefined
                  }
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[5px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Garment...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{isEdit ? "Update Apparel Style" : "Publish Product"}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
