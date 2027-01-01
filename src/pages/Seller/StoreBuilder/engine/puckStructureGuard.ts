/**
 * Zero-dependency structural guard for Puck documents so public storefront
 * routes can check for Puck content without statically importing @puckeditor/core.
 */
export interface MinimalPuckDataShape {
  root: { props?: Record<string, unknown> };
  content: Array<{ type: string; props: Record<string, unknown> }>;
}

export function isValidOlmartPuckDataStructure(
  candidate: unknown
): candidate is MinimalPuckDataShape {
  if (!candidate || typeof candidate !== "object") return false;
  const record = candidate as Record<string, unknown>;
  if (!Array.isArray(record.content)) return false;
  if (!record.root || typeof record.root !== "object") return false;
  return true;
}
