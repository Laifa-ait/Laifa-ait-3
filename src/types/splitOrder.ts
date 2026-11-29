/**
 * Strict domain contracts for multi-vendor split-order parcels.
 * Each vendor fulfills and ships an independent parcel with its own COD total.
 */

export interface PlacedSubOrderItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  sellerId: string;
  sellerName: string;
  selectedVariant: string | null;
}

export interface PlacedSubOrderSummary {
  orderId: string;
  parentOrderId: string;
  parcelIndex: number;
  parcelCount: number;
  sellerId: string;
  sellerName: string;
  itemsCount: number;
  subtotal: number;
  shippingTotal: number;
  discountAmount: number;
  total: number;
  codAmount: number;
  deliveryMethod: string;
  items: PlacedSubOrderItem[];
}

export interface SiblingParcelSummary {
  id: string;
  parcelIndex: number;
  parcelCount: number;
  sellerId: string;
  sellerName: string;
  status: string;
  total: number;
  shippingTotal: number;
  itemsCount: number;
}
