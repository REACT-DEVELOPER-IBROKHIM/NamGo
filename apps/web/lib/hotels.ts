export const formatPrice = (amount: number, notation: "standard" | "compact" = "standard") =>
  `${new Intl.NumberFormat("en-US", { notation }).format(amount)} UZS`;
