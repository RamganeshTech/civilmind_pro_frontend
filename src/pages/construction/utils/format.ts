// import { toast } from "../integration/crmAdapters";

import { toast } from "../../../components/ui/toast/Toast";

export const formatRupees = (amount: number): string => `₹${Math.round(Number.isFinite(amount) ? amount : 0).toLocaleString("en-IN")}`;
export const formatNumber = (value: number, digits = 2): string => (Number.isFinite(value) ? value.toLocaleString("en-IN", { maximumFractionDigits: digits }) : "0");
export const formatDate = (value: string | Date): string => new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const notifySuccess = (title: string, description: string): void => { toast.success(description); };
export const notifyError = (error: unknown, fallbackDescription: string): void => { toast.error( error instanceof Error && error.message ? error.message : fallbackDescription); };

/** Hands a generated file to the browser. The CRM's own download helper can replace this. */
export const downloadText = (fileName: string, mimeType: string, content: string): void => {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
