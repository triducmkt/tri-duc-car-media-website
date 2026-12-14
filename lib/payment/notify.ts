import { sendNotificationEmail } from "@/lib/email";
import { formatVnd } from "@/lib/servicesCatalog";

const esc = (v: unknown) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Emails the owner about a payment event. Never throws (payments must not fail on email). */
export async function notifyPayment(subject: string, rows: [string, unknown][]) {
  const html = `<table cellpadding="6" style="border-collapse:collapse;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="color:#4b5568">${esc(k)}</td><td><strong>${esc(v || "-")}</strong></td></tr>`)
    .join("")}</table>`;
  try {
    await sendNotificationEmail({ subject, html });
  } catch (error) {
    console.error("[payment] notify email failed:", error);
  }
}

export const vnd = (n: number) => formatVnd(n, "vi");
