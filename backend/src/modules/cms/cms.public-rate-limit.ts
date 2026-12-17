import rateLimit from "express-rate-limit";

export interface CmsPublicReadLimiterOptions {
  windowMs?: number;
  limit?: number;
}

/**
 * Public CMS reads are excluded from the global API limiter because the Next.js
 * server can fan requests through a small number of shared egress IPs. Keep a
 * separate, deliberately generous ceiling here so an abusive client is still
 * bounded without treating normal page rendering and prefetching like a form
 * submission.
 *
 * If the frontend is moved behind a shared server-side proxy, preserve the
 * high ceiling or move this protection to an edge cache/WAF with end-user IP
 * awareness rather than lowering it blindly.
 */
export function createCmsPublicReadLimiter(options: CmsPublicReadLimiterOptions = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    limit: options.limit ?? 3000,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many content requests. Please try again shortly.",
      },
    },
  });
}

export const cmsPublicReadLimiter = createCmsPublicReadLimiter();
