import heroShowroomImg from "../../assets/images/auto_hero_showroom_1795926466924.jpg";
import clio5Img from "../../assets/images/auto_clio5_rs_1795926467306.jpg";
import tucsonImg from "../../assets/images/auto_tucson_nline_1795926468343.jpg";
import golf8Img from "../../assets/images/auto_golf8_rline_1795926467795.jpg";
import peugeot208Img from "../../assets/images/auto_peugeot208_gt_1795926470209.jpg";
import dusterImg from "../../assets/images/auto_duster_extreme_1795926469716.jpg";

export const AUTO_STUDIO_IMAGES = {
  heroShowroom: heroShowroomImg,
  clio5: clio5Img,
  tucson: tucsonImg,
  golf8: golf8Img,
  peugeot208: peugeot208Img,
  duster: dusterImg,
} as const;

export function resolveVehiclePhoto(
  brand: string,
  model: string,
  presetId?: string
): string {
  const key = `${presetId || ""} ${brand} ${model}`.toLowerCase();
  if (key.includes("tucson") || key.includes("sportage") || key.includes("hyundai") || key.includes("kia")) {
    return AUTO_STUDIO_IMAGES.tucson;
  }
  if (key.includes("golf") || key.includes("volkswagen") || key.includes("audi") || key.includes("seat")) {
    return AUTO_STUDIO_IMAGES.golf8;
  }
  if (key.includes("208") || key.includes("peugeot") || key.includes("308") || key.includes("citroen")) {
    return AUTO_STUDIO_IMAGES.peugeot208;
  }
  if (key.includes("duster") || key.includes("dacia") || key.includes("500x") || key.includes("fiat") || key.includes("suv")) {
    return AUTO_STUDIO_IMAGES.duster;
  }
  if (key.includes("clio") || key.includes("renault") || key.includes("megane") || key.includes("symbol")) {
    return AUTO_STUDIO_IMAGES.clio5;
  }
  return AUTO_STUDIO_IMAGES.heroShowroom;
}

export function getVehicleGalleryImages(
  brand: string,
  model: string,
  presetId?: string
): string[] {
  const primary = resolveVehiclePhoto(brand, model, presetId);
  const secondaryPool = [
    AUTO_STUDIO_IMAGES.heroShowroom,
    AUTO_STUDIO_IMAGES.golf8,
    AUTO_STUDIO_IMAGES.peugeot208,
    AUTO_STUDIO_IMAGES.tucson,
    AUTO_STUDIO_IMAGES.clio5,
    AUTO_STUDIO_IMAGES.duster,
  ].filter((img) => img !== primary);

  return [primary, secondaryPool[0], secondaryPool[1]];
}

export function resolveAutoPartPhoto(category: string): string {
  switch (category) {
    case "moteur":
    case "freinage":
    case "suspension":
      return AUTO_STUDIO_IMAGES.heroShowroom;
    case "optique":
    case "carrosserie":
      return AUTO_STUDIO_IMAGES.peugeot208;
    case "casse_depecage":
      return AUTO_STUDIO_IMAGES.duster;
    default:
      return AUTO_STUDIO_IMAGES.golf8;
  }
}
