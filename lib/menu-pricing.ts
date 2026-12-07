export interface PricedVariation {
  price?: number
  priceAdjustment?: number
}

export function getVariationPrice(basePrice: number, variation: PricedVariation): number {
  return variation.price ?? basePrice + (variation.priceAdjustment ?? 0)
}

export function getMenuStartingPrice(item: { price: number; variations?: PricedVariation[] }): number {
  if (!item.variations?.length) return item.price
  return Math.min(...item.variations.map((variation) => getVariationPrice(item.price, variation)))
}
