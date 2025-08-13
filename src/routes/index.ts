import { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import { CacheService } from "../services/cache-service";
import { TailwindService } from "../services/tailwind-service";

export class Middleware {
  private cacheService: CacheService;
  private tailwindService: TailwindService;

  constructor(cacheService: CacheService, tailwindService: TailwindService) {
    this.cacheService = cacheService;
    this.tailwindService = tailwindService;
  }

  setupSecurity() {
    return helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          "style-src": ["'self'", "'unsafe-inline'"], // Allow inline styles for Tailwind
        },
      },
    });
  }

  setupCORS() {
    return cors();
  }

  setupStaticFiles() {
    return (req: Request, res: Response, next: NextFunction) => {
      // Serve static files from public directory
      if (req.path.startsWith("/public/")) {
        return next();
      }
      next();
    };
  }

  setupCache() {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = req.originalUrl;
      const cached = this.cacheService.get(key);

      if (cached) {
        return res.send(cached);
      }

      next();
    };
  }

  setupTailwindCSS() {
    return async (req: Request, res: Response, next: NextFunction) => {
      if (req.path === "/styles/main.css") {
        try {
          const css = await this.tailwindService.getCSS();
          res.type("text/css");
          return res.send(css);
        } catch (error) {
          console.error("Error serving CSS:", error);
          return res.status(404).send("CSS not found");
        }
      }
      next();
    };
  }

  setupErrorHandling() {
    return (error: Error, req: Request, res: Response, next: NextFunction) => {
      console.error("Error:", error);
      res.status(500).json({
        error: "Internal Server Error",
        message:
          process.env.NODE_ENV === "development"
            ? error.message
            : "Something went wrong",
      });
    };
  }

  setupNotFound() {
    return (req: Request, res: Response) => {
      res.status(404).json({
        error: "Not Found",
        message: `Route ${req.path} not found`,
      });
    };
  }
}
