import { Request, Response, NextFunction } from "express";
import { CmsPermission, hasCmsPermission, isCmsAdminRole } from "@skillbarter/shared";
import { verifyAccessToken, TokenPayload } from "../utils/security";
import { User, IUser } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { AppError } from "./errorHandler";

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      tokenPayload?: TokenPayload;
    }
  }
}

function createAuthenticate(options: { allowUnverifiedEmail?: boolean } = {}) {
  return async function authenticateRequest(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
      let token: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
      } else if (req.cookies?.accessToken) {
        token = req.cookies.accessToken;
      }

      if (!token) throw new AppError("Authentication required", 401, "UNAUTHORIZED");

      const payload = verifyAccessToken(token);
      if (!payload) throw new AppError("Invalid or expired session token", 401, "INVALID_TOKEN");

      const user = await User.findById(payload.userId);
      if (!user) throw new AppError("User account not found", 401, "USER_NOT_FOUND");
      if (user.passwordChangedAt && (!payload.iat || payload.iat < user.passwordChangedAt.getTime() / 1000)) {
        throw new AppError("Password changed; please sign in again", 401, "SESSION_REVOKED");
      }
      if (payload.sessionId) {
        const activeSession = await RefreshSession.findOne({
          userId: user._id,
          sessionId: payload.sessionId,
          expiresAt: { $gt: new Date() },
        }).select("_id").lean();
        if (!activeSession) {
          throw new AppError("Session has been revoked; please sign in again", 401, "SESSION_REVOKED");
        }
      }
      // Unverified members may complete onboarding, but normal protected APIs stay locked.
      if (!options.allowUnverifiedEmail && !user.isEmailVerified) {
        throw new AppError("Please verify your email address to access this feature.", 403, "EMAIL_NOT_VERIFIED");
      }
      if (user.isSuspended) {
        throw new AppError(
          `Your account has been suspended: ${user.suspensionReason || "Violation of terms"}`,
          403,
          "ACCOUNT_SUSPENDED"
        );
      }

      req.user = user;
      req.tokenPayload = payload;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authenticate = createAuthenticate();
export const authenticateForOnboarding = createAuthenticate({ allowUnverifiedEmail: true });

export function requireOnboardingCompleted(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    return next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
  }
  if (!req.user.onboardingCompleted) {
    return next(new AppError("Please complete onboarding before using this feature.", 403, "ONBOARDING_INCOMPLETE"));
  }
  next();
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      const payload = verifyAccessToken(token);
      if (payload) {
        const user = await User.findById(payload.userId);
        const tokenIsCurrent = !user?.passwordChangedAt || Boolean(payload.iat && payload.iat >= user.passwordChangedAt.getTime() / 1000);
        const sessionIsCurrent = !payload.sessionId || Boolean(user && await RefreshSession.exists({
          userId: user._id,
          sessionId: payload.sessionId,
          expiresAt: { $gt: new Date() },
        }));
        if (user && tokenIsCurrent && sessionIsCurrent && user.isEmailVerified && !user.isSuspended) {
          req.user = user;
          req.tokenPayload = payload;
        }
      }
    }
    next();
  } catch {
    next();
  }
}

export function requireRole(role: "admin" | "user") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
    if (role === "admin" && req.user.role !== "admin" && req.user.role !== "owner") {
      return next(new AppError("Administrative privileges required", 403, "FORBIDDEN"));
    }
    next();
  };
}

export function requireAnyCmsRole(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) return next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
  if (!isCmsAdminRole(req.user.role)) {
    return next(new AppError("CMS administrative privileges required", 403, "FORBIDDEN"));
  }
  next();
}

export function requireCmsPermission(permission: CmsPermission) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
    if (!hasCmsPermission(req.user.role, permission)) {
      return next(new AppError(`Insufficient permissions (${permission})`, 403, "FORBIDDEN"));
    }
    next();
  };
}
