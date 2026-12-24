import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User, IUser } from "../modules/user/user.model";

export interface JwtPayload {
  email: string;
  id: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      dbUser?: IUser;
    }
  }
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: Missing or malformed Bearer token",
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded || !decoded.email) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid token payload",
      });
      return;
    }
    req.user = {
      email: decoded.email.toLowerCase(),
      id: decoded.id,
      role: decoded.role,
    };
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Unauthorized: Invalid or expired token",
    });
  }
}

async function attachAndVerifyRole(
  req: Request,
  res: Response,
  next: NextFunction,
  expectedRole: "user" | "operator" | "admin",
  requireVerifiedOperator = false
) {
  try {
    if (!req.user?.email) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const dbUser = await User.findOne({ email: req.user.email });
    if (!dbUser) {
      res.status(401).json({ success: false, message: "User account not found" });
      return;
    }

    if (dbUser.role !== expectedRole) {
      res.status(403).json({
        success: false,
        message: `Forbidden: ${expectedRole} role required`,
      });
      return;
    }

    if (requireVerifiedOperator && !dbUser.isVerified) {
      res.status(403).json({
        success: false,
        message:
          "Forbidden: Your operator account is waiting for admin verification.",
      });
      return;
    }

    req.dbUser = dbUser;
    next();
  } catch (error) {
    next(error);
  }
}

export function verifyUser(req: Request, res: Response, next: NextFunction) {
  return attachAndVerifyRole(req, res, next, "user");
}

export function verifyOperator(req: Request, res: Response, next: NextFunction) {
  return attachAndVerifyRole(req, res, next, "operator", false);
}

export function verifyVerifiedOperator(
  req: Request,
  res: Response,
  next: NextFunction
) {
  return attachAndVerifyRole(req, res, next, "operator", true);
}

export function verifyAdmin(req: Request, res: Response, next: NextFunction) {
  return attachAndVerifyRole(req, res, next, "admin");
}
