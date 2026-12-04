import { sql } from "drizzle-orm";
import { db } from "@/db";
import { invoiceSequence } from "@/db/schema";
import type { SalePriceTier } from "@/app/sale/types";

const prefixes: Record<SalePriceTier, string> = {
  retail: "R",
  wholesale: "W",
  "delivery-wholesale": "D",
};

export async function createInvoiceNumber(tier: SalePriceTier) {
  const [sequence] = await db
    .insert(invoiceSequence)
    .values({ pricingTier: tier, lastNumber: 101 })
    .onConflictDoUpdate({
      target: invoiceSequence.pricingTier,
      set: {
        lastNumber: sql`${invoiceSequence.lastNumber} + 1`,
      },
    })
    .returning({ number: invoiceSequence.lastNumber });

  if (!sequence) {
    throw new Error(`Could not allocate invoice number for ${tier}.`);
  }
  return `${prefixes[tier]}${sequence.number}`;
}
