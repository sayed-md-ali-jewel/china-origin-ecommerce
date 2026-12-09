"use client";

import { useState } from "react";
import { BRAND } from "@/lib/constants";
import { Mail, Phone, MapPin, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    toast.success("Message transmitted to our concierge desk.");
  };

  return (
    <div className="sf-container py-16 space-y-12">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--sf-accent)] dark:text-amber-400">
          Concierge & Client Care
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold uppercase tracking-wider text-[var(--sf-title)] dark:text-white">
          Get in Touch With Our Specialists
        </h1>
        <p className="text-xs sm:text-sm text-[var(--sf-subtitle)] max-w-md mx-auto">
          For retail inquiries, corporate wholesale consultation, or press relations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
        {/* Contact Info */}
        <div className="md:col-span-5 bg-[var(--sf-footer-bg)] text-white rounded-2xl p-8 space-y-8">
          <div>
            <h3 className="font-serif text-2xl font-bold uppercase tracking-wide">
              {BRAND.name}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Global Headquarters & Commercial Showroom
            </p>
          </div>

          <div className="space-y-5 text-xs text-zinc-300">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[var(--sf-accent)] brightness-125 flex-shrink-0 mt-0.5" />
              <span>{BRAND.address}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[var(--sf-accent)] brightness-125 flex-shrink-0" />
              <span>{BRAND.phone}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[var(--sf-accent)] brightness-125 flex-shrink-0" />
              <span>{BRAND.email}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[var(--sf-accent)] brightness-125 flex-shrink-0" />
              <span>B2B Wholesale: {BRAND.wholesaleEmail}</span>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-800 text-xs text-zinc-400 space-y-1">
            <p className="font-semibold text-white">Commercial Hours:</p>
            <p>Monday - Friday: 8:00 AM - 7:00 PM EST</p>
            <p>Saturday: 9:00 AM - 4:00 PM EST</p>
          </div>
        </div>

        {/* Form */}
        <div className="md:col-span-7 bg-[var(--sf-surface-bg)] dark:bg-zinc-900 border border-[var(--sf-border)] dark:border-zinc-800 rounded-2xl p-8 shadow-sm">
          {sent ? (
            <div className="text-center py-12 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-bold uppercase">Thank You</h3>
              <p className="text-xs text-zinc-500">
                Our client desk will reply within one business day.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
                    Your Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
                  Subject / Department
                </label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="e.g. Retail Order Tracking or Wholesale Inquiry"
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors p-2.5">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
                  Message Details *
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] dark:bg-white dark:hover:bg-zinc-200 text-[var(--sf-btn-text)] dark:text-zinc-950 !rounded-[5px] text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition"
              >
                <Send className="w-4 h-4" /> Send Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

