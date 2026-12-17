"use client";

import React, { useCallback, useEffect, useState } from "react";
import { hasCmsPermission, type ServiceItemDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { MediaPickerModal } from "../../components/cms/MediaPickerModal";
import { ImagePlus, Plus, Trash2 } from "lucide-react";

export function ServicesManagerTab({
  userRole,
  onNotify,
}: {
  userRole: string;
  onNotify: (msg: string) => void;
}) {
  const canEdit = hasCmsPermission(userRole, "cms:content:edit");
  const canPublish = hasCmsPermission(userRole, "cms:content:publish");
  const canDelete = hasCmsPermission(userRole, "cms:content:delete");

  const [services, setServices] = useState<ServiceItemDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [itemType, setItemType] = useState<"service" | "product">("service");
  const [category, setCategory] = useState("Core Platform");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [benefitsText, setBenefitsText] = useState("");
  const [useCasesText, setUseCasesText] = useState("");
  const [pricingLabel, setPricingLabel] = useState("Free for Members");
  const [pricingAmount, setPricingAmount] = useState("");
  const [comparisonHighlight, setComparisonHighlight] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Get Started");
  const [ctaHref, setCtaHref] = useState("/register");
  const [order, setOrder] = useState(0);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.cms.admin.listServices();
      setServices(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load services");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const selectService = (svc: ServiceItemDto) => {
    setSelectedId(svc.id);
    setName(svc.name);
    setSlug(svc.slug);
    setItemType(svc.itemType);
    setCategory(svc.category);
    setShortDescription(svc.shortDescription);
    setDescription(svc.description);
    setFeaturesText(svc.features.join("\n"));
    setBenefitsText(svc.benefits.join("\n"));
    setUseCasesText(svc.useCases.join("\n"));
    setPricingLabel(svc.pricingLabel);
    setPricingAmount(svc.pricingAmount);
    setComparisonHighlight(svc.comparisonHighlight);
    setImageUrl(svc.imageUrl || "");
    setCtaLabel(svc.ctaLabel || "Get Started");
    setCtaHref(svc.ctaHref || "/register");
    setOrder(svc.order);
  };

  const resetNew = () => {
    setSelectedId(null);
    setName("");
    setSlug("");
    setItemType("service");
    setCategory("Core Platform");
    setShortDescription("");
    setDescription("");
    setFeaturesText("");
    setBenefitsText("");
    setUseCasesText("");
    setPricingLabel("Free for Members");
    setPricingAmount("");
    setComparisonHighlight("");
    setImageUrl("");
    setCtaLabel("Get Started");
    setCtaHref("/register");
    setOrder(services.length + 1);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        itemType,
        category: category.trim(),
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        features: featuresText.split("\n").map((s) => s.trim()).filter(Boolean),
        benefits: benefitsText.split("\n").map((s) => s.trim()).filter(Boolean),
        useCases: useCasesText.split("\n").map((s) => s.trim()).filter(Boolean),
        pricingLabel: pricingLabel.trim(),
        pricingAmount: pricingAmount.trim(),
        billingPeriod: "",
        comparisonHighlight: comparisonHighlight.trim(),
        imageUrl: imageUrl.trim(),
        galleryUrls: [],
        ctaLabel: ctaLabel.trim(),
        ctaHref: ctaHref.trim() || "/register",
        isFeatured: false,
        order,
      };
      if (selectedId) {
        await api.cms.admin.updateService(selectedId, payload);
        await api.cms.admin.revalidate(["/", "/services"]);
        onNotify("Service updated.");
      } else {
        const res = await api.cms.admin.createService(payload);
        setSelectedId(res.service.id);
        onNotify("Service created as Draft.");
      }
      await loadServices();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save service");
    }
  };

  const active = services.find((s) => s.id === selectedId) || null;

  return (
    <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
      <aside className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[#aab4c2]">
            Services &amp; Products ({services.length})
          </h3>
          {canEdit && (
            <button type="button" onClick={resetNew} className="inline-flex items-center gap-1 rounded-lg bg-[#d31d24] px-2.5 py-1.5 text-[11px] font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          )}
        </div>
        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading services...</p>
        ) : (
          <div className="space-y-1.5">
            {services.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => selectService(svc)}
                className={`w-full rounded-xl border p-3 text-left ${
                  selectedId === svc.id
                    ? "border-[#d31d24] bg-white shadow-sm dark:bg-[#171c26]"
                    : "border-slate-200 bg-white/70 dark:border-[#2b3442] dark:bg-[#171c26]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">{svc.name}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{svc.status}</span>
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">{svc.itemType} · {svc.category}</p>
              </button>
            ))}
          </div>
        )}
      </aside>

      <div className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}

        {active && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2b3442] dark:bg-[#171c26]">
            <span className="text-xs font-bold">{active.name} · {active.status}</span>
            <div className="flex flex-wrap gap-2">
              {canPublish && (
                <>
                  <button type="button" onClick={async () => { await api.cms.admin.publishService(active.id, "publish"); await api.cms.admin.revalidate(["/", "/services"]); onNotify("Service published."); await loadServices(); }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Publish</button>
                  <button type="button" onClick={async () => { await api.cms.admin.publishService(active.id, "unpublish"); await api.cms.admin.revalidate(["/", "/services"]); onNotify("Service set to Draft."); await loadServices(); }} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold">Draft</button>
                  <button type="button" onClick={async () => { await api.cms.admin.publishService(active.id, "archive"); await api.cms.admin.revalidate(["/", "/services"]); onNotify("Service archived."); await loadServices(); }} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700">Archive</button>
                </>
              )}
              {canDelete && (
                <button type="button" onClick={async () => { if (!confirm("Delete this service?")) return; await api.cms.admin.deleteService(active.id); resetNew(); await loadServices(); }} aria-label="Delete service" className="rounded-lg border border-rose-200 p-1.5 text-rose-700">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold">Name</label>
              <input required disabled={!canEdit} value={name} onChange={(e) => { setName(e.target.value); if (!selectedId) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")); }} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Slug</label>
              <input required disabled={!canEdit} value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Type</label>
              <select disabled={!canEdit} value={itemType} onChange={(e) => setItemType(e.target.value as "service" | "product")} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]">
                <option value="service">Service</option>
                <option value="product">Product Feature</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold">Category</label>
              <input required disabled={!canEdit} value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Pricing Label</label>
              <input disabled={!canEdit} value={pricingLabel} onChange={(e) => setPricingLabel(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Image URL</label>
              <div className="mt-1 flex gap-2">
                <input disabled={!canEdit} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                {canEdit && <button type="button" onClick={() => setMediaOpen(true)} className="inline-flex items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold"><ImagePlus className="h-3.5 w-3.5" /> Pick</button>}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold">Short Summary</label>
            <input required disabled={!canEdit} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
          </div>
          <div>
            <label className="block text-xs font-semibold">Full Description</label>
            <textarea required disabled={!canEdit} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold">Features (1 per line)</label>
              <textarea disabled={!canEdit} rows={4} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Benefits (1 per line)</label>
              <textarea disabled={!canEdit} rows={4} value={benefitsText} onChange={(e) => setBenefitsText(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Use Cases (1 per line)</label>
              <textarea disabled={!canEdit} rows={4} value={useCasesText} onChange={(e) => setUseCasesText(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input disabled={!canEdit} placeholder="Comparison highlight" value={comparisonHighlight} onChange={(e) => setComparisonHighlight(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            <input disabled={!canEdit} placeholder="CTA Button Label" value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            <input disabled={!canEdit} placeholder="CTA URL" value={ctaHref} onChange={(e) => setCtaHref(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
          </div>

          {canEdit && (
            <button type="submit" className="rounded-xl bg-[#d31d24] px-5 py-2 text-xs font-semibold text-white hover:bg-[#b71920]">
              {selectedId ? "Save Service Changes" : "Create Draft Service"}
            </button>
          )}
        </form>
      </div>

      <MediaPickerModal open={mediaOpen} onClose={() => setMediaOpen(false)} kindFilter="image" onSelect={(asset) => setImageUrl(asset.url)} />
    </div>
  );
}
