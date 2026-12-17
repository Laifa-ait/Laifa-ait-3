import { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import crypto from "crypto";
import { safeLogger } from "../utils/logger";

function getParsedAllowedOrigins(): string[] {
  const list = ["https://olmart.dz", "https://www.olmart.dz"];
  const canonicalDomain = process.env.CANONICAL_DOMAIN;
  if (canonicalDomain) {
    const clean = canonicalDomain.replace(/^https?:\/\//, "").trim();
    if (clean) {
      list.push(`https://${clean}`, `https://www.${clean}`);
    }
  }
  const envOrigins = process.env.ALLOWED_ORIGINS;
  if (envOrigins) {
    envOrigins.split(",").forEach((item) => {
      const trimmed = item.trim();
      if (trimmed) list.push(trimmed);
    });
  }
  return list;
}

const isAiStudioSharedPreview = (): boolean =>
  !process.env.VITEST && /^ais-pre-/i.test(String(process.env.K_SERVICE || ""));

function isAllowedPreviewOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    const hostname = url.hostname.toLowerCase();
    const previewAllowed =
      process.env.NODE_ENV !== "production" ||
      process.env.ALLOW_PREVIEW_ORIGINS === "true" ||
      isAiStudioSharedPreview();
    const isAiStudioConsole =
      hostname === "ai.studio" ||
      hostname === "aistudio.google.com" ||
      hostname.endsWith(".ai.studio") ||
      hostname.endsWith(".aistudio.google.com");

    if (isAiStudioConsole && url.protocol === "https:") {
      return previewAllowed;
    }

    if (hostname.endsWith(".run.app") && url.protocol === "https:") {
      if (isAiStudioSharedPreview()) {
        return /^ais-(dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/.test(hostname);
      }
      return process.env.NODE_ENV !== "production" || process.env.ALLOW_PREVIEW_ORIGINS === "true";
    }

    if (process.env.NODE_ENV === "production") {
      return false;
    }

    const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
    return isLocal && (url.protocol === "https:" || url.protocol === "http:");
  } catch {
    return false;
  }
}

export const corsOptions: cors.CorsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    if (!origin) return callback(null, true);
    const allowedOrigins = getParsedAllowedOrigins();
    if (allowedOrigins.includes(origin) || isAllowedPreviewOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Firebase-Auth",
    "X-Requested-With",
    "X-CSRF-Token",
    "X-XSRF-Token",
    "csrf-token",
  ],
};

export const corsMiddleware = cors(corsOptions);

export function preventDirectCloudRunAccess(req: Request, res: Response, next: NextFunction) {
  const enforceCanonical = process.env.ENFORCE_CANONICAL_DOMAIN === "true";
  const canonicalDomain = process.env.CANONICAL_DOMAIN;

  if (enforceCanonical && canonicalDomain) {
    if (
      req.path === "/health" ||
      req.path.startsWith("/health/") ||
      req.path === "/healthz" ||
      req.path === "/livez" ||
      req.path === "/readyz" ||
      req.path.startsWith("/api/health") ||
      req.path.startsWith("/api/v1/health")
    ) {
      return next();
    }
    const host = (req.headers.host || "").toLowerCase();
    const cleanCanonical = canonicalDomain.replace(/^https?:\/\//, "").trim().toLowerCase();
    const isCanonicalHost = host === cleanCanonical || host === `www.${cleanCanonical}`;

    if (!isCanonicalHost) {
      safeLogger.warn("[Olmart Security] ⚠️ Redirecting non-canonical host to canonical domain", {
        host,
        canonicalDomain: cleanCanonical,
      });
      if (req.method === "GET" && !req.path.startsWith("/api/")) {
        return res.redirect(301, `https://${cleanCanonical}${req.originalUrl}`);
      }
      return res.status(403).json({
        success: false,
        error: `L'accès direct via ${host} n'est pas autorisé. Veuillez utiliser https://${cleanCanonical}`,
      });
    }
  }
  next();
}

export function nonceMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.locals.cspNonce = crypto.randomBytes(16).toString("base64");
  next();
}

export function injectNonceToHtml(html: string, nonce: string): string {
  if (!nonce) return html;
  return html
    .replace(/%%CSP_NONCE%%/g, nonce)
    .replace(/<script\b([^>]*)>/gi, (match, attrs) => {
      if (attrs.includes("nonce=") || attrs.includes("src=")) {
        return match;
      }
      return `<script nonce="${nonce}"${attrs}>`;
    });
}

const prodFrameAncestorsBase = [
  "'self'", "https://olmart.dz", "https://www.olmart.dz",
];

const previewFrameAncestors = [
  "https://*.google.com", "https://*.aistudio.google.com", "https://aistudio.google.com",
  "https://*.google.dev", "https://google.dev", "https://*.ai.studio", "https://ai.studio",
  "https://*.googleusercontent.com",
];

const devFrameAncestors = [
  ...prodFrameAncestorsBase,
  ...previewFrameAncestors,
  "http://localhost:*",
  "http://127.0.0.1:*",
];

const prodExternalScriptDomains = [
  "'self'", "blob:", "https://apis.google.com", "https://maps.googleapis.com",
  "https://*.googleapis.com", "https://www.gstatic.com", "https://*.gstatic.com",
  "https://www.googletagmanager.com", "https://*.googletagmanager.com", "https://cdn.jsdelivr.net",
];

const devScriptSrc = [...prodExternalScriptDomains, "'unsafe-inline'", "'unsafe-eval'"];

const sharedImgSrc = [
  "'self'", "data:", "blob:", "https://firebasestorage.googleapis.com", "https://storage.googleapis.com",
  "https://*.googleusercontent.com", "https://images.unsplash.com", "https://*.gstatic.com",
  "https://www.google-analytics.com", "https://olmart.dz", "https://www.olmart.dz",
];

const prodConnectSrc = [
  "'self'", "https://olmart.dz", "https://www.olmart.dz", "https://*.googleapis.com",
  "https://fonts.googleapis.com", "https://fonts.gstatic.com", "https://*.gstatic.com",
  "https://*.firebaseio.com", "https://*.firebase.com", "https://*.google-analytics.com",
  "https://*.clients6.google.com", "wss://*.firebaseio.com",
];

const devConnectSrc = [...prodConnectSrc, "https://*.ai.studio", "https://*.google.com", "wss:", "ws:"];

const sharedBaseCspDirectives = {
  defaultSrc: ["'self'"],
  workerSrc: ["'self'", "blob:"],
  styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
  fontSrc: ["'self'", "https://fonts.gstatic.com", "data:", "https://cdn.jsdelivr.net"],
  frameSrc: ["'self'", "https://*.firebaseapp.com", "https://*.google.com", "https://apis.google.com"],
  objectSrc: ["'none'"],
  reportUri: "/api/v1/csp-report",
};

const nonceHeaderDirective = (_req: unknown, res: unknown): string => {
  const locals = (res as { locals?: { cspNonce?: string } })?.locals;
  const nonce =
    typeof locals?.cspNonce === "string" && locals.cspNonce.length > 0
      ? locals.cspNonce
      : crypto.randomBytes(16).toString("base64");
  if (locals && !locals.cspNonce) locals.cspNonce = nonce;
  return `'nonce-${nonce}'`;
};

function createHelmetProd(allowPreviewOrigins: boolean) {
  const frameAncestors = allowPreviewOrigins ? [...prodFrameAncestorsBase, ...previewFrameAncestors] : prodFrameAncestorsBase;
  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      reportOnly: false,
      directives: {
        ...sharedBaseCspDirectives,
        scriptSrc: [...prodExternalScriptDomains, nonceHeaderDirective],
        scriptSrcElem: [...prodExternalScriptDomains, nonceHeaderDirective],
        imgSrc: sharedImgSrc,
        connectSrc: prodConnectSrc,
        frameAncestors,
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "same-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    xFrameOptions: false,
    noSniff: true,
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  });
}

const helmetProdStrict = createHelmetProd(false);
const helmetProdPreview = createHelmetProd(true);

const helmetDev = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    reportOnly: false,
    directives: {
      ...sharedBaseCspDirectives,
      scriptSrc: devScriptSrc,
      scriptSrcElem: devScriptSrc,
      imgSrc: ["*", "data:", "blob:"],
      connectSrc: devConnectSrc,
      frameAncestors: devFrameAncestors,
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: false,
  crossOriginOpenerPolicy: false,
  xFrameOptions: false,
  noSniff: true,
});

export function helmetMiddleware(req: Request, res: Response, next: NextFunction) {
  if (process.env.NODE_ENV === "production") {
    const allowPreview = process.env.ALLOW_PREVIEW_ORIGINS === "true" || isAiStudioSharedPreview();
    return allowPreview ? helmetProdPreview(req, res, next) : helmetProdStrict(req, res, next);
  }
  return helmetDev(req, res, next);
}
