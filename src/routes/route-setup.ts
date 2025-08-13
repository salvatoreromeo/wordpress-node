import { Express } from "express";
import { RouteHandlers } from "./route-handlers";
import { TailwindService } from "../services/tailwind-service";

export class RouteSetup {
  private app: Express;
  private handlers: RouteHandlers;
  private tailwindService: TailwindService;

  constructor(
    app: Express,
    handlers: RouteHandlers,
    tailwindService: TailwindService
  ) {
    this.app = app;
    this.handlers = handlers;
    this.tailwindService = tailwindService;
  }

  setupRoutes(): void {
    // Home page
    this.app.get("/", this.handlers.handlePage.bind(this.handlers));

    // WordPress meta redirects
    this.app.get(
      "/sitemap.xml",
      this.handlers.handleRedirectToWP.bind(this.handlers)
    );
    this.app.get(
      "/robots.txt",
      this.handlers.handleRedirectToWP.bind(this.handlers)
    );
    this.app.get(
      "/wp-sitemap.xml",
      this.handlers.handleRedirectToWP.bind(this.handlers)
    );
    this.app.get(
      "/llm.txt",
      this.handlers.handleRedirectToWP.bind(this.handlers)
    );
    this.app.get("/feed", this.handlers.handleRedirectToWP.bind(this.handlers));
    this.app.get("/rss", this.handlers.handleRedirectToWP.bind(this.handlers));

    // Tailwind CSS API endpoints for dynamic compilation
    if (this.tailwindService) {
      this.app.post(
        "/api/tailwind/compile",
        this.handlers.handleTailwindCompile.bind(this.handlers)
      );
      this.app.get(
        "/api/tailwind/status",
        this.handlers.handleTailwindStatus.bind(this.handlers)
      );
    }

    // Search functionality
    this.app.get("/search", this.handlers.handleSearch.bind(this.handlers));

    // Dynamic pages and posts
    this.app.get("/:slug", this.handlers.handlePage.bind(this.handlers));
    this.app.get(
      "/category/:slug",
      this.handlers.handleArchive.bind(this.handlers)
    );
    this.app.get("/tag/:slug", this.handlers.handleArchive.bind(this.handlers));
    this.app.get(
      "/:year/:month/:slug",
      this.handlers.handlePage.bind(this.handlers)
    );

    // API endpoints for AJAX requests
    this.app.get("/api/posts", (req, res) =>
      this.handlers.handleAPIRequest("posts", req, res)
    );
    this.app.get("/api/pages", (req, res) =>
      this.handlers.handleAPIRequest("pages", req, res)
    );
    this.app.get(
      "/api/menus/:slug",
      this.handlers.handleMenuRequest.bind(this.handlers)
    );
  }
}
