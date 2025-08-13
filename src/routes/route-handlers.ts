import { Request, Response } from "express";
import { WordPressAPIService } from "../services/wordpress-api";
import { TemplateService } from "../services/template-service";
import { CacheService } from "../services/cache-service";
import { TailwindService } from "../services/tailwind-service";
import { WPContent } from "../types";

export class RouteHandlers {
  private wpService: WordPressAPIService;
  private templateService: TemplateService;
  private cacheService: CacheService;
  private tailwindService: TailwindService;

  constructor(
    wpService: WordPressAPIService,
    templateService: TemplateService,
    cacheService: CacheService,
    tailwindService: TailwindService
  ) {
    this.wpService = wpService;
    this.templateService = templateService;
    this.cacheService = cacheService;
    this.tailwindService = tailwindService;
  }

  async handlePage(req: Request, res: Response): Promise<void> {
    try {
      const slug = req.params.slug || "home";
      let wpData: WPContent[] | WPContent | null = null;
      let templateName = "index.html";

      if (slug !== "home") {
        wpData = await this.wpService.getContent(slug);
        if (wpData) {
          templateName = wpData.type === "post" ? "single.html" : "page.html";
        }
      } else {
        wpData = await this.wpService.getPosts();
        templateName = "index.html";
      }

      // If no WordPress data is available, provide fallback content
      if (!wpData || (Array.isArray(wpData) && wpData.length === 0)) {
        wpData = [
          {
            id: 1,
            title: { rendered: "Welcome to BrowserBot" },
            content: {
              rendered:
                "<p>Your WordPress headless site is running! WordPress API is not yet fully configured, but the site structure is working.</p>",
            },
            excerpt: { rendered: "WordPress headless site" },
            type: "post",
            slug: slug,
            date: new Date().toISOString(),
            status: "publish",
          },
        ];
      }

      const html = await this.templateService.renderTemplate(templateName, {
        content: wpData!,
        slug: slug,
        request: req,
      });

      this.cacheService.set(req.originalUrl, html);
      res.send(html);
    } catch (error) {
      console.error("Page handling error:", error);
      res.status(500).send(
        await this.templateService.renderTemplate("404.html", {
          request: req,
        })
      );
    }
  }

  async handleSearch(req: Request, res: Response): Promise<void> {
    try {
      const query = (req.query.s || req.query.q || "") as string;
      const page = parseInt(req.query.page as string) || 1;

      if (!query) {
        return res.redirect("/");
      }

      const searchResults = await this.wpService.searchContent(query, page);
      const html = await this.templateService.renderTemplate("search.html", {
        query: query,
        results: searchResults,
        page: page,
        request: req,
      });

      res.send(html);
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).send(
        await this.templateService.renderTemplate("404.html", {
          request: req,
        })
      );
    }
  }

  async handleArchive(req: Request, res: Response): Promise<void> {
    try {
      const { slug } = req.params;
      const type = req.path.startsWith("/category/") ? "categories" : "tags";
      const page = parseInt(req.query.page as string) || 1;

      const archiveData = await this.wpService.getArchive(type, slug, page);
      const html = await this.templateService.renderTemplate("archive.html", {
        archive: archiveData,
        slug: slug,
        page: page,
        request: req,
      });

      res.send(html);
    } catch (error) {
      console.error("Archive error:", error);
      res.status(500).send(
        await this.templateService.renderTemplate("404.html", {
          request: req,
        })
      );
    }
  }

  async handleRedirectToWP(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.wpService.redirectToWP(req.path);
      res.set("Content-Type", result.contentType);
      res.send(result.data);
    } catch (error) {
      console.error("WP redirect error:", error);
      res.status(404).send("Not found");
    }
  }

  async handleTailwindCompile(req: Request, res: Response): Promise<void> {
    try {
      await this.tailwindService.compileCSS();
      res.json({
        success: true,
        message: "CSS compiled successfully",
      });
    } catch (error) {
      console.error("API CSS compilation failed:", error);
      res.status(500).json({
        error: "CSS compilation failed",
        details: (error as Error).message,
      });
    }
  }

  async handleTailwindStatus(req: Request, res: Response): Promise<void> {
    try {
      const status = await this.tailwindService.getStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: "Failed to get Tailwind status" });
    }
  }

  async handleTailwindCSS(req: Request, res: Response): Promise<void> {
    try {
      const css = await this.tailwindService.getCSS();
      res.type("text/css");
      res.send(css);
    } catch (error) {
      console.error("Error serving CSS:", error);
      res.status(404).send("CSS not found");
    }
  }

  async handleAPIRequest(
    type: "posts" | "pages",
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.per_page as string) || 10;

      const data = await this.wpService.getAPIResponse(type, page, perPage);
      res.json(data);
    } catch (error) {
      console.error(`API ${type} error:`, error);
      res.status(500).json({ error: `Failed to fetch ${type}` });
    }
  }

  async handleMenuRequest(req: Request, res: Response): Promise<void> {
    try {
      const { slug } = req.params;
      const menu = await this.wpService.getMenu(slug);
      res.json({ items: menu });
    } catch (error) {
      console.error("Menu API error:", error);
      res.status(500).json({ error: "Failed to fetch menu" });
    }
  }
}
