import { BRAND } from "@/lib/constants";
import Image from "next/image";
import Link from "next/link";
import { Award, Factory, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";

export const metadata = {
  title: `About Our Atelier & Factory | ${BRAND.name}`,
  description: "The story, heritage, and dual manufacturing model of AURA Apparel.",
};

export default function AboutPage() {
  return (
    <div className="space-y-16 py-12">
      <div className="sf-container text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
          Heritage & Manufacturing
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
          Precision Tailoring Meets High-Scale Production
        </h1>
        <p className="text-base text-zinc-500 max-w-2xl mx-auto leading-relaxed">
          Founded on the principle that luxury fashion and industrial manufacturing scale need not be mutually exclusive.
        </p>
      </div>

      <div className="sf-container">
        <div className="relative h-[420px] rounded-2xl overflow-hidden shadow-lg">
          <Image
            src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?q=80&w=1600&auto=format&fit=crop"
            alt="Garment atelier production line"
            fill
            className="object-cover"
          />
        </div>
      </div>

      <div className="sf-container space-y-8 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
        <p>
          At <strong>{BRAND.name}</strong>, we bridge the traditional divide between boutique fashion houses and industrial garment factories. For individual retail customers, we deliver timeless luxury silhouettes crafted from certified long-staple cottons, raw selvedge denim, pure silk, and fine cashmere.
        </p>
        <p>
          Concurrently, our B2B wholesale infrastructure empowers independent boutiques, global apparel labels, and department stores to manufacture custom runs starting from low minimum order quantities (MOQ 20 pcs) with transparent, real-time volume pricing tiers.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
          <div className="p-6 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
            <Award className="w-6 h-6 text-amber-600" />
            <h3 className="font-bold uppercase text-zinc-900 dark:text-zinc-100 text-xs tracking-wider">
              Artisanal Standards
            </h3>
            <p className="text-xs text-zinc-500">
              Each garment passes a rigorous 4-point quality inspection before client dispatch.
            </p>
          </div>

          <div className="p-6 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
            <Factory className="w-6 h-6 text-amber-600" />
            <h3 className="font-bold uppercase text-zinc-900 dark:text-zinc-100 text-xs tracking-wider">
              50k Monthly Units
            </h3>
            <p className="text-xs text-zinc-500">
              High-throughput cutting, sewing, and finishing lines for reliable delivery schedules.
            </p>
          </div>

          <div className="p-6 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
            <ShieldCheck className="w-6 h-6 text-amber-600" />
            <h3 className="font-bold uppercase text-zinc-900 dark:text-zinc-100 text-xs tracking-wider">
              B2B Trust & Terms
            </h3>
            <p className="text-xs text-zinc-500">
              Advance deposit arrangements, formal quotations, and full sample prototyping.
            </p>
          </div>
        </div>

        <div className="pt-8 text-center">
          <Link
            href="/bulk-order"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold uppercase tracking-widest rounded-lg transition"
          >
            Launch a Bulk Run <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

