export const saleQueryKeys = {
  catalog: ["catalog"] as const,
  drafts: ["sales", "drafts"] as const,
  history: (search: string) => ["sales", "history", search] as const,
  historyFilters: ["sales", "history-filters"] as const,
  returns: (saleId: string) => ["sales", saleId, "returns"] as const,
  customerSearch: (query: string) => ["customers", "search", query] as const,
  customerCredits: ["customers", "credits"] as const,
  customerCredit: (customerId: string) =>
    ["customers", customerId, "credit"] as const,
};
