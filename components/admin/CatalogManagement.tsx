"use client";

import Image from "next/image";
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Box,
  CheckCircle2,
  ImagePlus,
  Layers3,
  PackagePlus,
  Pencil,
  Plus,
  Save,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import type { Product } from "@/app/sale/types";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type SubCategory = {
  id: string;
  categoryId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type CatalogCategory = {
  id: string;
  name: string;
  iconPath: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  subCategories: SubCategory[];
};

type CatalogBrand = {
  id: string;
  name: string;
  imagePath: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type AdminProduct = Product & {
  sku: string | null;
  barcode: string | null;
  description: string | null;
  brandId: string;
  categoryId: string;
  subCategoryId: string | null;
  image2: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type ProductForm = {
  sku: string;
  barcode: string;
  name: string;
  hindiName: string;
  description: string;
  brandId: string;
  categoryId: string;
  subCategoryId: string;
  image1Path: string;
  image2Path: string;
  unit: string;
  unitPrice: string;
  packType: string;
  bulkPackType: string;
  bulkPackSize: string;
  retailPrice: string;
  wholesalePrice: string;
  deliveryWholesalePrice: string;
  mrp: string;
  isActive: boolean;
};

type UploadKind = "category-icon" | "brand-image" | "product-image";
type CatalogTab = "products" | "categories" | "brands";

const catalogKeys = {
  categories: ["admin-catalog", "categories"] as const,
  brands: ["admin-catalog", "brands"] as const,
  products: ["admin-catalog", "products"] as const,
};

const packTypes = [
  "piece",
  "wrapper",
  "polybag",
  "pouch",
  "jar",
  "bottle",
  "strip",
  "box",
  "tin",
  "container",
  "tray",
];
const bulkPackTypes = [
  "carton",
  "cardboard box",
  "bag",
  "crate",
  "tray",
  "bundle",
  "sack",
];
const noCategories: CatalogCategory[] = [];
const noBrands: CatalogBrand[] = [];
const noProducts: AdminProduct[] = [];

const fieldClass =
  "mt-1.5 h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none transition focus:border-blue-400";
const textAreaClass =
  "mt-1.5 min-h-24 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-400";
const labelClass = "block text-xs font-medium text-slate-400";
const sectionClass =
  "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSubCategory(value: unknown): value is SubCategory {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.categoryId === "string" &&
    typeof value.name === "string" &&
    typeof value.isActive === "boolean" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

function isCategory(value: unknown): value is CatalogCategory {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (typeof value.iconPath === "string" || value.iconPath === null) &&
    typeof value.isActive === "boolean" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string" &&
    Array.isArray(value.subCategories) &&
    value.subCategories.every(isSubCategory)
  );
}

function isBrand(value: unknown): value is CatalogBrand {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (typeof value.imagePath === "string" || value.imagePath === null) &&
    (typeof value.description === "string" || value.description === null) &&
    typeof value.isActive === "boolean" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

function isProduct(value: unknown): value is AdminProduct {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (typeof value.sku === "string" || value.sku === null) &&
    (typeof value.barcode === "string" || value.barcode === null) &&
    typeof value.name === "string" &&
    typeof value.hindiName === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    typeof value.brand === "string" &&
    typeof value.brandId === "string" &&
    typeof value.category === "string" &&
    typeof value.categoryId === "string" &&
    (typeof value.subCategoryId === "string" || value.subCategoryId === null) &&
    (typeof value.image2 === "string" || value.image2 === null) &&
    typeof value.image === "string" &&
    typeof value.unit === "string" &&
    typeof value.bulkPackSize === "number" &&
    typeof value.retailPrice === "number" &&
    typeof value.wholesalePrice === "number" &&
    typeof value.deliveryWholesalePrice === "number" &&
    typeof value.mrp === "number" &&
    typeof value.isActive === "boolean" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

function parseList<T>(
  value: unknown,
  key: string,
  isItem: (item: unknown) => item is T,
  label: string,
) {
  if (
    !isRecord(value) ||
    !Array.isArray(value[key]) ||
    !value[key].every(isItem)
  ) {
    throw new Error(`The server returned invalid ${label}.`);
  }
  return value[key];
}

async function uploadImage(file: File, kind: UploadKind) {
  const formData = new FormData();
  formData.set("file", file);
  formData.set("kind", kind);
  const payload = await requestJson("/api/admin/catalog/images", {
    method: "POST",
    body: formData,
  });
  if (!isRecord(payload) || typeof payload.imagePath !== "string") {
    throw new Error("The server returned an invalid image path.");
  }
  return payload.imagePath;
}

function moneyInputValue(value: string | undefined) {
  if (!value) return "";
  const amount = Number(value.replace(/[^\d.]/g, ""));
  return Number.isFinite(amount) ? String(amount) : "";
}

function emptyProductForm(
  categories: CatalogCategory[],
  brands: CatalogBrand[],
): ProductForm {
  return {
    sku: "",
    barcode: "",
    name: "",
    hindiName: "",
    description: "",
    brandId: brands.find((brand) => brand.isActive)?.id ?? "",
    categoryId: categories.find((category) => category.isActive)?.id ?? "",
    subCategoryId: "",
    image1Path: "",
    image2Path: "",
    unit: "",
    unitPrice: "",
    packType: "piece",
    bulkPackType: "carton",
    bulkPackSize: "1",
    retailPrice: "",
    wholesalePrice: "",
    deliveryWholesalePrice: "",
    mrp: "",
    isActive: true,
  };
}

function productToForm(product: AdminProduct): ProductForm {
  return {
    sku: product.sku ?? "",
    barcode: product.barcode ?? "",
    name: product.name,
    hindiName: product.hindiName ?? "",
    description: product.description ?? "",
    brandId: product.brandId,
    categoryId: product.categoryId,
    subCategoryId: product.subCategoryId ?? "",
    image1Path: product.image,
    image2Path: product.image2 ?? "",
    unit: product.unit,
    unitPrice: moneyInputValue(product.unitPrice),
    packType: product.packType,
    bulkPackType: product.bulkPackType,
    bulkPackSize: String(product.bulkPackSize),
    retailPrice: String(product.retailPrice),
    wholesalePrice: String(product.wholesalePrice),
    deliveryWholesalePrice: String(product.deliveryWholesalePrice),
    mrp: String(product.mrp),
    isActive: product.isActive,
  };
}

function ImagePreview({
  src,
  alt,
  size = 56,
}: {
  src: string | null | undefined;
  alt: string;
  size?: number;
}) {
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-950"
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image
          alt={alt}
          className="object-contain p-1"
          fill
          sizes={`${size}px`}
          src={src}
          unoptimized
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-slate-600">
          <ImagePlus aria-hidden="true" size={18} />
        </div>
      )}
    </div>
  );
}

function UploadField({
  label,
  kind,
  imagePath,
  accept,
  required,
  onChange,
  onRemove,
}: {
  label: string;
  kind: UploadKind;
  imagePath: string | null;
  accept: string;
  required?: boolean;
  onChange: (path: string) => void;
  onRemove?: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      onChange(await uploadImage(file, kind));
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Unable to upload this image.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className={labelClass}>
        {label}
        <span className="mt-1.5 flex min-h-16 items-center gap-3 rounded-lg border border-dashed border-slate-700 bg-slate-950 px-3 py-2">
          <ImagePreview alt={label} size={48} src={imagePath} />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-slate-200">
              {busy ? "Uploading…" : imagePath ? "Change image" : "Choose image"}
            </span>
            <span className="mt-1 block text-[11px] text-slate-500">
              {kind === "category-icon"
                ? "PNG only · up to 5 MB"
                : "PNG, JPEG or WebP · up to 5 MB"}
            </span>
          </span>
          <input
            accept={accept}
            className="sr-only"
            disabled={busy}
            onChange={(event) => void handleFileChange(event)}
            required={required && !imagePath}
            type="file"
          />
        </span>
      </label>
      {imagePath && onRemove && (
        <button
          className="mt-1 text-xs text-slate-500 hover:text-rose-300"
          onClick={onRemove}
          type="button"
        >
          Remove image
        </button>
      )}
      {error && (
        <p className="mt-1 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function CatalogManagement() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<CatalogTab>("products");
  const [successMessage, setSuccessMessage] = useState("");
  const categoriesQuery = useQuery({
    queryKey: catalogKeys.categories,
    queryFn: async ({ signal }) =>
      parseList(
        await requestJson("/api/admin/catalog/categories", { signal }),
        "categories",
        isCategory,
        "categories",
      ),
  });
  const brandsQuery = useQuery({
    queryKey: catalogKeys.brands,
    queryFn: async ({ signal }) =>
      parseList(
        await requestJson("/api/admin/catalog/brands", { signal }),
        "brands",
        isBrand,
        "brands",
      ),
  });
  const productsQuery = useQuery({
    queryKey: catalogKeys.products,
    queryFn: async ({ signal }) =>
      parseList(
        await requestJson("/api/admin/catalog/products", { signal }),
        "products",
        isProduct,
        "products",
      ),
  });
  const categories = categoriesQuery.data ?? noCategories;
  const brands = brandsQuery.data ?? noBrands;
  const products = productsQuery.data ?? noProducts;
  const loading =
    categoriesQuery.isPending || brandsQuery.isPending || productsQuery.isPending;
  const error =
    categoriesQuery.error?.message ??
    brandsQuery.error?.message ??
    productsQuery.error?.message;

  async function refreshCatalog() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: catalogKeys.categories }),
      queryClient.invalidateQueries({ queryKey: catalogKeys.brands }),
      queryClient.invalidateQueries({ queryKey: catalogKeys.products }),
      queryClient.invalidateQueries({ queryKey: saleQueryKeys.catalog }),
    ]);
  }

  function showSuccess(message: string) {
    setSuccessMessage(message);
  }

  const tabs: { value: CatalogTab; label: string; icon: typeof Box }[] = [
    { value: "products", label: "Products", icon: Box },
    { value: "categories", label: "Categories & sub-categories", icon: Layers3 },
    { value: "brands", label: "Brands", icon: Tags },
  ];

  return (
    <section className="flex min-h-0 flex-col gap-4 md:h-full">
      {successMessage && (
        <div
          aria-atomic="true"
          aria-live="polite"
          className="fixed right-4 top-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-emerald-500/30 bg-slate-900 px-4 py-3 text-sm text-emerald-100 shadow-xl"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="shrink-0 text-emerald-400" size={18} />
          <span className="flex-1">{successMessage}</span>
          <button
            aria-label="Dismiss notification"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={() => setSuccessMessage("")}
            type="button"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2">
        {tabs.map(({ value, label, icon: Icon }) => (
          <button
            aria-pressed={tab === value}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition ${
              tab === value
                ? "bg-blue-500 text-white"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
            key={value}
            onClick={() => setTab(value)}
            type="button"
          >
            <Icon aria-hidden="true" size={16} />
            {label}
          </button>
        ))}
      </div>

      <div className="md:h-full md:min-h-0 md:flex-1">
        {loading ? (
          <div className="animate-pulse space-y-3">
            <div className="h-20 rounded-2xl bg-slate-900" />
            <div className="h-72 rounded-2xl bg-slate-900" />
          </div>
        ) : error ? (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200" role="alert">
            {error}
          </p>
        ) : tab === "categories" ? (
          <CategoryManager
            categories={categories}
            onChanged={refreshCatalog}
            onSuccess={showSuccess}
          />
        ) : tab === "brands" ? (
          <BrandManager
            brands={brands}
            onChanged={refreshCatalog}
            onSuccess={showSuccess}
          />
        ) : (
          <ProductManager
            brands={brands}
            categories={categories}
            onChanged={refreshCatalog}
            onSuccess={showSuccess}
            products={products}
          />
        )}
      </div>
    </section>
  );
}

function CategoryManager({
  categories,
  onChanged,
  onSuccess,
}: {
  categories: CatalogCategory[];
  onChanged: () => Promise<void>;
  onSuccess: (message: string) => void;
}) {
  const [editing, setEditing] = useState<CatalogCategory | null>(null);
  const [name, setName] = useState("");
  const [iconPath, setIconPath] = useState("");
  const [newSubCategory, setNewSubCategory] = useState<Record<string, string>>({});
  const [subCategoryEdits, setSubCategoryEdits] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  function startEdit(category: CatalogCategory) {
    setEditing(category);
    setName(category.name);
    setIconPath(category.iconPath ?? "");
    setError("");
  }

  function resetForm() {
    setEditing(null);
    setName("");
    setIconPath("");
    setError("");
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    const wasEditing = Boolean(editing);
    const savedName = name.trim();
    try {
      await requestJson(
        editing
          ? `/api/admin/catalog/categories/${encodeURIComponent(editing.id)}`
          : "/api/admin/catalog/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            ...(iconPath ? { iconPath } : {}),
          }),
        },
      );
      await onChanged();
      resetForm();
      onSuccess(`Category ${wasEditing ? "updated" : "created"}: ${savedName}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save category.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function deleteCategory(category: CatalogCategory) {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    setError("");
    try {
      await requestJson(
        `/api/admin/catalog/categories/${encodeURIComponent(category.id)}`,
        { method: "DELETE" },
      );
      await onChanged();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete category.",
      );
    }
  }

  async function addSubCategory(categoryId: string) {
    const value = newSubCategory[categoryId] ?? "";
    if (!value.trim()) return;
    setError("");
    const savedName = value.trim();
    try {
      await requestJson("/api/admin/catalog/sub-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, name: value }),
      });
      setNewSubCategory((current) => ({ ...current, [categoryId]: "" }));
      await onChanged();
      onSuccess(`Sub-category created: ${savedName}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to add sub-category.");
    }
  }

  async function updateSubCategory(subCategory: SubCategory) {
    const value = subCategoryEdits[subCategory.id] ?? subCategory.name;
    setError("");
    const savedName = value.trim();
    try {
      await requestJson(
        `/api/admin/catalog/sub-categories/${encodeURIComponent(subCategory.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: value }),
        },
      );
      setSubCategoryEdits((current) => {
        const next = { ...current };
        delete next[subCategory.id];
        return next;
      });
      await onChanged();
      onSuccess(`Sub-category updated: ${savedName}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update sub-category.");
    }
  }

  async function deleteSubCategory(subCategory: SubCategory) {
    if (!window.confirm(`Delete "${subCategory.name}"?`)) return;
    setError("");
    try {
      await requestJson(
        `/api/admin/catalog/sub-categories/${encodeURIComponent(subCategory.id)}`,
        { method: "DELETE" },
      );
      await onChanged();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete sub-category.");
    }
  }

  return (
    <div className="grid gap-5 md:h-full md:min-h-0 md:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
      <form className={`${sectionClass} space-y-4 md:min-h-0 md:overflow-y-auto md:overscroll-contain md:panel-scroll`} inert={saving} onSubmit={(event) => void saveCategory(event)}>
        <div className="flex items-center gap-2">
          <Layers3 aria-hidden="true" className="text-blue-300" size={18} />
          <h2 className="font-semibold text-white">
            {editing ? "Edit category" : "Create category"}
          </h2>
        </div>
        <label className={labelClass}>
          Category name
          <input
            className={fieldClass}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </label>
        <UploadField
          accept="image/png"
          imagePath={iconPath || null}
          kind="category-icon"
          label="Category icon"
          onChange={setIconPath}
          required={!editing}
        />
        <p className="text-xs text-slate-500">
          Use a PNG icon. Sub-categories are managed alongside each category.
        </p>
        {error && (
          <p className="text-sm text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-400"
            disabled={saving}
            type="submit"
          >
            <Save aria-hidden="true" size={15} />
            {editing ? "Save category" : "Create category"}
          </button>
          {editing && (
            <button
              className="h-10 rounded-lg border border-slate-700 px-3 text-sm text-slate-300 hover:bg-slate-800"
              onClick={resetForm}
              type="button"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className={`${sectionClass} flex min-h-0 flex-col space-y-3`}>
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-white">Categories</h2>
            <p className="mt-1 text-xs text-slate-500">
              Add and organize sub-categories here without leaving the page.
            </p>
          </div>
          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
            {categories.length}
          </span>
        </div>
        {categories.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No categories yet.</p>
        ) : (
          <div className="space-y-3 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:panel-scroll md:pr-1">
            {categories.map((category) => (
              <article
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                key={category.id}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <ImagePreview alt={`${category.name} icon`} src={category.iconPath} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{category.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      ID: {category.id} · {category.subCategories.length} sub-categories
                    </p>
                  </div>
                  <button
                    aria-label={`Edit ${category.name}`}
                    className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                    onClick={() => startEdit(category)}
                    type="button"
                  >
                    <Pencil aria-hidden="true" size={15} />
                  </button>
                  <button
                    aria-label={`Delete ${category.name}`}
                    className="flex size-9 items-center justify-center rounded-lg border border-rose-500/20 text-rose-300 hover:bg-rose-500/10"
                    onClick={() => void deleteCategory(category)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={15} />
                  </button>
                </div>
                <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                  {category.subCategories.map((subCategory) => (
                    <div className="flex items-center gap-2" key={subCategory.id}>
                      <input
                        aria-label={`Sub-category name in ${category.name}`}
                        className="h-9 min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm text-slate-200 outline-none focus:border-blue-400"
                        maxLength={120}
                        onChange={(event) =>
                          setSubCategoryEdits((current) => ({
                            ...current,
                            [subCategory.id]: event.target.value,
                          }))
                        }
                        value={subCategoryEdits[subCategory.id] ?? subCategory.name}
                      />
                      <button
                        aria-label={`Save ${subCategory.name}`}
                        className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                        onClick={() => void updateSubCategory(subCategory)}
                        type="button"
                      >
                        <Save aria-hidden="true" size={14} />
                      </button>
                      <button
                        aria-label={`Delete ${subCategory.name}`}
                        className="flex size-9 items-center justify-center rounded-lg border border-rose-500/20 text-rose-300 hover:bg-rose-500/10"
                        onClick={() => void deleteSubCategory(subCategory)}
                        type="button"
                      >
                        <X aria-hidden="true" size={15} />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`New sub-category for ${category.name}`}
                      className="h-9 min-w-0 flex-1 rounded-lg border border-dashed border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none focus:border-blue-400"
                      maxLength={120}
                      onChange={(event) =>
                        setNewSubCategory((current) => ({
                          ...current,
                          [category.id]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void addSubCategory(category.id);
                        }
                      }}
                      placeholder="Add a sub-category"
                      value={newSubCategory[category.id] ?? ""}
                    />
                    <button
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                      onClick={() => void addSubCategory(category.id)}
                      type="button"
                    >
                      <Plus aria-hidden="true" size={14} />
                      Add
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function BrandManager({
  brands,
  onChanged,
  onSuccess,
}: {
  brands: CatalogBrand[];
  onChanged: () => Promise<void>;
  onSuccess: (message: string) => void;
}) {
  const [editing, setEditing] = useState<CatalogBrand | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  function resetForm() {
    setEditing(null);
    setName("");
    setDescription("");
    setImagePath("");
    setError("");
  }

  function startEdit(brand: CatalogBrand) {
    setEditing(brand);
    setName(brand.name);
    setDescription(brand.description ?? "");
    setImagePath(brand.imagePath ?? "");
    setError("");
  }

  async function saveBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    const wasEditing = Boolean(editing);
    const savedName = name.trim();
    try {
      await requestJson(
        editing
          ? `/api/admin/catalog/brands/${encodeURIComponent(editing.id)}`
          : "/api/admin/catalog/brands",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description, ...(imagePath ? { imagePath } : {}) }),
        },
      );
      await onChanged();
      resetForm();
      onSuccess(`Brand ${wasEditing ? "updated" : "created"}: ${savedName}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save brand.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function deleteBrand(brand: CatalogBrand) {
    if (!window.confirm(`Delete "${brand.name}"?`)) return;
    setError("");
    try {
      await requestJson(`/api/admin/catalog/brands/${encodeURIComponent(brand.id)}`, {
        method: "DELETE",
      });
      await onChanged();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete brand.");
    }
  }

  return (
    <div className="grid gap-5 md:h-full md:min-h-0 md:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
      <form className={`${sectionClass} space-y-4 md:min-h-0 md:overflow-y-auto md:overscroll-contain md:panel-scroll`} inert={saving} onSubmit={(event) => void saveBrand(event)}>
        <div className="flex items-center gap-2">
          <Tags aria-hidden="true" className="text-blue-300" size={18} />
          <h2 className="font-semibold text-white">{editing ? "Edit brand" : "Create brand"}</h2>
        </div>
        <label className={labelClass}>
          Brand name
          <input
            className={fieldClass}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </label>
        <label className={labelClass}>
          Description
          <textarea
            className={textAreaClass}
            maxLength={1000}
            onChange={(event) => setDescription(event.target.value)}
            value={description}
          />
        </label>
        <UploadField
          accept="image/png,image/jpeg,image/webp"
          imagePath={imagePath || null}
          kind="brand-image"
          label="Brand image"
          onChange={setImagePath}
          required={!editing}
        />
        {error && (
          <p className="text-sm text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-400"
            disabled={saving}
            type="submit"
          >
            <Save aria-hidden="true" size={15} />
            {editing ? "Save brand" : "Create brand"}
          </button>
          {editing && (
            <button
              className="h-10 rounded-lg border border-slate-700 px-3 text-sm text-slate-300 hover:bg-slate-800"
              onClick={resetForm}
              type="button"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
      <section className={`${sectionClass} flex min-h-0 flex-col space-y-3`}>
        <h2 className="font-semibold text-white">Brands</h2>
        {brands.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No brands yet.</p>
        ) : (
          <div className="divide-y divide-slate-800 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:panel-scroll md:pr-1">
            {brands.map((brand) => (
              <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0" key={brand.id}>
                <ImagePreview alt={`${brand.name} image`} src={brand.imagePath} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{brand.name}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {brand.description || `ID: ${brand.id}`}
                  </p>
                </div>
                <button
                  aria-label={`Edit ${brand.name}`}
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                  onClick={() => startEdit(brand)}
                  type="button"
                >
                  <Pencil aria-hidden="true" size={15} />
                </button>
                <button
                  aria-label={`Delete ${brand.name}`}
                  className="flex size-9 items-center justify-center rounded-lg border border-rose-500/20 text-rose-300 hover:bg-rose-500/10"
                  onClick={() => void deleteBrand(brand)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ProductManager({
  brands,
  categories,
  products,
  onChanged,
  onSuccess,
}: {
  brands: CatalogBrand[];
  categories: CatalogCategory[];
  products: AdminProduct[];
  onChanged: () => Promise<void>;
  onSuccess: (message: string) => void;
}) {
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState<ProductForm>(() =>
    emptyProductForm(categories, brands),
  );
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  function update<Key extends keyof ProductForm>(key: Key, value: ProductForm[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(product: AdminProduct) {
    setEditing(product);
    setForm(productToForm(product));
    setError("");
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyProductForm(categories, brands));
    setError("");
  }

  async function handleImageUpload(
    event: ChangeEvent<HTMLInputElement>,
    field: "image1Path" | "image2Path",
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      update(field, await uploadImage(file, "product-image"));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Unable to upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    const wasEditing = Boolean(editing);
    const savedName = form.name.trim();
    const payload = {
      ...form,
      subCategoryId: form.subCategoryId || null,
      image1Path: form.image1Path || null,
      image2Path: form.image2Path || null,
      unitPrice: form.unitPrice.trim() ? Number(form.unitPrice) : null,
      bulkPackSize: Number(form.bulkPackSize),
      retailPrice: Number(form.retailPrice),
      wholesalePrice: Number(form.wholesalePrice),
      deliveryWholesalePrice: Number(form.deliveryWholesalePrice),
      mrp: Number(form.mrp),
    };
    try {
      await requestJson(
        editing
          ? `/api/admin/catalog/products/${encodeURIComponent(editing.id)}`
          : "/api/admin/catalog/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      await onChanged();
      resetForm();
      onSuccess(`Product ${wasEditing ? "updated" : "created"}: ${savedName}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save product.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function archiveProduct(product: AdminProduct) {
    if (!window.confirm(`Deactivate "${product.name}"? It will no longer appear in sales.`)) {
      return;
    }
    setError("");
    try {
      await requestJson(
        `/api/admin/catalog/products/${encodeURIComponent(product.id)}`,
        { method: "DELETE" },
      );
      await onChanged();
      if (editing?.id === product.id) resetForm();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to deactivate product.");
    }
  }

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [
        product.name,
        product.hindiName,
        product.sku,
        product.barcode,
        product.brand,
        product.category,
        product.subCategory,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [products, search]);
  const availableSubCategories =
    categories.find((category) => category.id === form.categoryId)?.subCategories
      .filter((subCategory) => subCategory.isActive) ?? [];
  const activeBrands = brands.filter(
    (brand) => brand.isActive || brand.id === form.brandId,
  );
  const activeCategories = categories.filter(
    (category) => category.isActive || category.id === form.categoryId,
  );

  return (
    <div className="space-y-5 md:grid md:h-full md:min-h-0 md:grid-cols-[minmax(24rem,0.9fr)_minmax(0,1.1fr)] md:gap-5 md:space-y-0">
      {brands.filter((brand) => brand.isActive).length === 0 ||
      categories.filter((category) => category.isActive).length === 0 ? (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-100 md:col-span-2">
          Create an active category and brand before adding products.
        </div>
      ) : null}
      <form className={`${sectionClass} space-y-5 md:min-h-0 md:overflow-y-auto md:overscroll-contain md:panel-scroll`} inert={saving || uploading} onSubmit={(event) => void saveProduct(event)}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <PackagePlus aria-hidden="true" className="text-blue-300" size={19} />
            <div>
              <h2 className="font-semibold text-white">
                {editing ? "Edit product" : "Create product"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Required: names, brand, category, unit description, and all four prices. Prices are in rupees.
              </p>
            </div>
          </div>
          {editing && (
            <span className="rounded-full bg-slate-800 px-3 py-1 text-[11px] text-slate-400">
              Product ID: {editing.id}
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelClass}>
            English name
            <input
              className={fieldClass}
              maxLength={120}
              onChange={(event) => update("name", event.target.value)}
              required
              value={form.name}
            />
          </label>
          <label className={labelClass}>
            Hindi name
            <input
              className={fieldClass}
              lang="hi"
              maxLength={120}
              onChange={(event) => update("hindiName", event.target.value)}
              required
              value={form.hindiName}
            />
          </label>
          <label className={labelClass}>
            Brand
            <select
              className={fieldClass}
              onChange={(event) => update("brandId", event.target.value)}
              required
              value={form.brandId}
            >
              <option value="">Select brand</option>
              {activeBrands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Category
            <select
              className={fieldClass}
              onChange={(event) => {
                update("categoryId", event.target.value);
                update("subCategoryId", "");
              }}
              required
              value={form.categoryId}
            >
              <option value="">Select category</option>
              {activeCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Sub-category
            <select
              className={fieldClass}
              onChange={(event) => update("subCategoryId", event.target.value)}
              value={form.subCategoryId}
            >
              <option value="">None</option>
              {availableSubCategories.map((subCategory) => (
                <option key={subCategory.id} value={subCategory.id}>
                  {subCategory.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Package / unit description
            <input
              className={fieldClass}
              maxLength={120}
              onChange={(event) => update("unit", event.target.value)}
              placeholder="e.g. 80 pieces, 500 g"
              required
              value={form.unit}
            />
          </label>
        </div>

        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Pricing</h3>
            <p className="mt-1 text-xs text-slate-500">
              All four prices are required. Enter 0 only when the item is free.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ["retailPrice", "Retail price (₹)", "Normal per-unit counter-sale price."],
              ["wholesalePrice", "Wholesale price (₹)", "Price used for wholesale orders."],
              [
                "deliveryWholesalePrice",
                "Delivery wholesale price (₹)",
                "Price used for delivery-wholesale orders.",
              ],
              ["mrp", "MRP (₹)", "Maximum retail price printed on the product."],
            ] as const).map(([field, label, help]) => (
              <label className={labelClass} key={field}>
                {label}
                <input
                  className={fieldClass}
                  min={0}
                  onChange={(event) => update(field, event.target.value)}
                  required
                  step="0.01"
                  type="number"
                  value={form[field]}
                />
                <span className="mt-1 block text-[11px] text-slate-500">
                  {help}
                </span>
              </label>
            ))}
          </div>
        </section>

        <details className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-200">
            More product details (optional)
          </summary>
          <p className="mt-1 text-xs text-slate-500">
            SKU, barcode, description, images, and unit price are optional. Pack defaults are piece, carton, and 1 pack per carton.
          </p>
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                SKU
                <input
                  className={fieldClass}
                  maxLength={80}
                  onChange={(event) => update("sku", event.target.value)}
                  value={form.sku}
                />
              </label>
              <label className={labelClass}>
                Barcode
                <input
                  className={fieldClass}
                  maxLength={80}
                  onChange={(event) => update("barcode", event.target.value)}
                  value={form.barcode}
                />
              </label>
            </div>
            <label className={labelClass}>
              Product description
              <textarea
                className={textAreaClass}
                maxLength={2000}
                onChange={(event) => update("description", event.target.value)}
                value={form.description}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className={labelClass}>
                Pack type
                <select
                  className={fieldClass}
                  onChange={(event) => update("packType", event.target.value)}
                  value={form.packType}
                >
                  {packTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Bulk pack type
                <select
                  className={fieldClass}
                  onChange={(event) => update("bulkPackType", event.target.value)}
                  value={form.bulkPackType}
                >
                  {bulkPackTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Packs per bulk unit
                <input
                  className={fieldClass}
                  min={1}
                  onChange={(event) => update("bulkPackSize", event.target.value)}
                  required
                  type="number"
                  value={form.bulkPackSize}
                />
              </label>
              <label className={labelClass}>
                Unit price (optional, ₹)
                <input
                  className={fieldClass}
                  min={0}
                  onChange={(event) => update("unitPrice", event.target.value)}
                  step="0.01"
                  type="number"
                  value={form.unitPrice}
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ["image1Path", "Primary product image"],
                ["image2Path", "Second product image (optional)"],
              ] as const).map(([field, label]) => (
                <label className={labelClass} key={field}>
                  {label}
                  <span className="mt-1.5 flex min-h-16 items-center gap-3 rounded-lg border border-dashed border-slate-700 bg-slate-950 px-3 py-2">
                    <ImagePreview alt={label} size={48} src={form[field] || null} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-slate-200">
                        {uploading ? "Uploading…" : form[field] ? "Change image" : "Choose image"}
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-500">
                        PNG, JPEG or WebP · up to 5 MB
                      </span>
                    </span>
                    <input
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={uploading}
                      onChange={(event) => void handleImageUpload(event, field)}
                      type="file"
                    />
                  </span>
                  {form[field] && (
                    <button
                      className="mt-1 text-xs text-slate-500 hover:text-rose-300"
                      onClick={() => update(field, "")}
                      type="button"
                    >
                      Remove image
                    </button>
                  )}
                </label>
              ))}
            </div>
          </div>
        </details>

        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input
            checked={form.isActive}
            onChange={(event) => update("isActive", event.target.checked)}
            type="checkbox"
          />
          Product is active and visible in sales
        </label>
        {error && (
          <p className="text-sm text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
          <button
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={uploading || saving}
            type="submit"
          >
            <Save aria-hidden="true" size={15} />
            {editing ? "Save changes" : "Create product"}
          </button>
          {editing && (
            <button
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm text-slate-300 hover:bg-slate-800"
              onClick={resetForm}
              type="button"
            >
              <X aria-hidden="true" size={15} />
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <section className={`${sectionClass} flex min-h-0 flex-col`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-white">Product catalog</h2>
            <p className="mt-1 text-xs text-slate-500">
              {products.length} products · inactive products are retained for past sales
            </p>
          </div>
          <label className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              size={16}
            />
            <input
              className={`${fieldClass} pl-9`}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              value={search}
            />
          </label>
        </div>
        {filteredProducts.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No products found.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-800 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:panel-scroll md:pr-2">
            {filteredProducts.map((product) => (
              <article className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0" key={product.id}>
                <ImagePreview alt={`${product.name} image`} src={product.image} size={60} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">{product.name}</p>
                    {!product.isActive && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {product.hindiName} · {product.brand} · {product.category}
                    {product.subCategory ? ` / ${product.subCategory}` : ""}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Retail ₹{product.retailPrice.toFixed(2)} · MRP ₹{product.mrp.toFixed(2)}
                    {product.sku ? ` · SKU ${product.sku}` : ""}
                  </p>
                </div>
                <button
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  onClick={() => startEdit(product)}
                  type="button"
                >
                  <Pencil aria-hidden="true" size={14} />
                  Edit
                </button>
                {product.isActive && (
                  <button
                    aria-label={`Deactivate ${product.name}`}
                    className="flex size-9 items-center justify-center rounded-lg border border-amber-500/20 text-amber-300 hover:bg-amber-500/10"
                    onClick={() => void archiveProduct(product)}
                    type="button"
                  >
                    <Archive aria-hidden="true" size={15} />
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
