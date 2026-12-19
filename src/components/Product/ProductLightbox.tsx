import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, ZoomIn, ZoomOut, RotateCcw, Package } from "lucide-react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { useTranslation } from "react-i18next";
import { getOptimizedImageUrl } from "../../utils/imageUtils";

interface ProductLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  title: string;
}

export const ProductLightbox: React.FC<ProductLightboxProps> = ({
  isOpen,
  onClose,
  imageUrl,
  title,
}) => {
  const { t } = useTranslation();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(!imageUrl);
  }, [imageUrl, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyWidth = document.body.style.width;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] bg-[#141414]/95 backdrop-blur-sm touch-none overscroll-none"
          onClick={onClose}
        >
          <div
            className="absolute top-0 start-0 w-full p-5 sm:p-6 flex items-center justify-between text-white z-[10000]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-0.5 min-w-0 pe-4">
              <h3 className="text-sm font-sans font-bold tracking-tight text-white truncate">
                {title}
              </h3>
              <p className="text-[11px] text-[#E7E3DC]/75 font-medium">
                {t("product.details.zoom_hint", {
                  defaultValue: "Pincez ou cliquez pour agrandir en HD",
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close", { defaultValue: "Fermer" })}
              className="p-2.5 bg-white/10 hover:bg-white/20 active:scale-95 rounded-full transition-all border border-white/15 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          <div
            className="absolute inset-0 w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {imgFailed ? (
              <div className="flex flex-col items-center justify-center text-[#E7E3DC]/70 gap-3">
                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <Package className="w-7 h-7" strokeWidth={1.5} />
                </div>
                <span className="text-xs uppercase tracking-widest font-semibold">
                  {t("product.details.no_image", { defaultValue: "Visuel produit" })}
                </span>
              </div>
            ) : (
              <TransformWrapper
                initialScale={1}
                initialPositionX={0}
                initialPositionY={0}
                panning={{ disabled: false }}
                limitToBounds={true}
                centerOnInit={true}
                centerZoomedOut={true}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <div
                    onContextMenu={(e) => e.preventDefault()}
                    className="w-full h-full flex items-center justify-center"
                  >
                    <TransformComponent
                      wrapperStyle={{ width: "100vw", height: "100vh" }}
                      contentStyle={{ width: "max-content", height: "max-content" }}
                    >
                      <img
                        loading="eager"
                        src={getOptimizedImageUrl(imageUrl, 1200)}
                        alt={title}
                        draggable={false}
                        onError={() => setImgFailed(true)}
                        className="max-h-screen max-w-[100vw] object-contain select-none block"
                      />
                    </TransformComponent>

                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-5 bg-[#141414]/90 backdrop-blur-xl px-6 py-3 rounded-full border border-white/15 shadow-2xl z-[10000]">
                      <button
                        type="button"
                        onClick={() => zoomIn()}
                        className="p-1.5 text-white/75 hover:text-white transition-colors cursor-pointer"
                        aria-label="Zoom avant"
                      >
                        <ZoomIn className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => zoomOut()}
                        className="p-1.5 text-white/75 hover:text-white transition-colors cursor-pointer"
                        aria-label="Zoom arrière"
                      >
                        <ZoomOut className="w-5 h-5" />
                      </button>
                      <div className="h-4 w-px bg-white/15" />
                      <button
                        type="button"
                        onClick={() => resetTransform()}
                        className="p-1.5 text-white/75 hover:text-white transition-colors cursor-pointer"
                        aria-label="Réinitialiser le zoom"
                      >
                        <RotateCcw className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </TransformWrapper>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
