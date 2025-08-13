import express, { Express } from "express";
import { WrapperConfig, TailwindConfig } from "./types";
import { WordPressAPIService } from "./services/wordpress-api";
import { TailwindService } from "./services/tailwind-service";
import { TemplateService } from "./services/template-service";
import { CacheService } from "./services/cache-service";
import { RouteHandlers } from "./routes/route-handlers";
import { Middleware } from "./routes";
import { RouteSetup } from "./routes/route-setup";

export class WordPressHeadlessWrapper {
  private app: Express;
  private config: Required<WrapperConfig>;
  private tailwindConfig: TailwindConfig;

  // Services
  private wpService: WordPressAPIService;
  private tailwindService: TailwindService;
  private templateService: TemplateService;
  private cacheService: CacheService;

  // Handlers and utilities
  private routeHandlers: RouteHandlers;
  private middleware: Middleware;
  private routeSetup: RouteSetup;

  constructor(config: WrapperConfig = {}) {
    this.app = express();
    this.config = {
      wpBaseUrl: config.wpBaseUrl || process.env.WP_BASE_URL || "",
      templatesDir: config.templatesDir || "./templates",
      port: config.port || parseInt(process.env.PORT || "3003"),
      cacheTimeout: config.cacheTimeout || 300000, // 5 minutes
      tailwind: {
        enabled: true,
        configPath: "./tailwind.config.js",
        inputPath: "./templates/input.css",
        outputPath: "./public/styles/main.css",
        minify: process.env.NODE_ENV === "production",
        watch: process.env.NODE_ENV === "development",
        ...config.tailwind,
      },
    };

    this.tailwindConfig = {
      enabled: this.config.tailwind.enabled!,
      configPath: this.config.tailwind.configPath!,
      inputPath: this.config.tailwind.inputPath!,
      outputPath: this.config.tailwind.outputPath!,
      minify: this.config.tailwind.minify!,
      watch: this.config.tailwind.watch!,
    };

    if (!this.config.wpBaseUrl) {
      throw new Error("WordPress base URL is required");
    }

    // Initialize services
    this.wpService = new WordPressAPIService(this.config.wpBaseUrl);
    this.tailwindService = new TailwindService(this.tailwindConfig);
    this.cacheService = new CacheService(this.config.cacheTimeout);
    this.templateService = new TemplateService(
      this.config.templatesDir,
      this.wpService,
      this.tailwindConfig.enabled
    );

    // Initialize handlers and utilities
    this.routeHandlers = new RouteHandlers(
      this.wpService,
      this.templateService,
      this.cacheService,
      this.tailwindService
    );
    this.middleware = new Middleware(this.cacheService, this.tailwindService);
    this.routeSetup = new RouteSetup(
      this.app,
      this.routeHandlers,
      this.tailwindService
    );
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(this.middleware.setupSecurity());

    // CORS middleware
    this.app.use(this.middleware.setupCORS());

    // JSON parsing middleware
    this.app.use(express.json());

    // Static files middleware
    this.app.use(express.static("public"));
    this.app.use(this.middleware.setupStaticFiles());

    // Cache middleware
    this.app.use(this.middleware.setupCache());

    // Tailwind CSS middleware
    this.app.use(this.middleware.setupTailwindCSS());
  }

  private setupRoutes(): void {
    this.routeSetup.setupRoutes();

    // Error handling middleware (must be last)
    this.app.use(this.middleware.setupErrorHandling());
    this.app.use(this.middleware.setupNotFound());
  }

  public async start(): Promise<void> {
    // Initialize Tailwind CSS
    await this.tailwindService.initialize();

    this.app.listen(this.config.port, () => {
      console.log(
        `🚀 WordPress Headless Wrapper running on port ${this.config.port}`
      );
      console.log(`📡 WordPress URL: ${this.config.wpBaseUrl}`);
      console.log(`📁 Templates directory: ${this.config.templatesDir}`);

      if (this.tailwindConfig.enabled) {
        console.log(`🎨 Tailwind CSS v4: Enabled`);
        console.log(`   📝 Input: ${this.tailwindConfig.inputPath}`);
        console.log(`   📦 Output: ${this.tailwindConfig.outputPath}`);
        console.log(`   👀 Watch: ${this.tailwindConfig.watch ? "Yes" : "No"}`);
        console.log(
          `   📦 Minify: ${this.tailwindConfig.minify ? "Yes" : "No"}`
        );
      } else {
        console.log(`🎨 Tailwind CSS: Disabled`);
      }
    });
  }

  public getApp(): Express {
    return this.app;
  }

  public async stop(): Promise<void> {
    await this.tailwindService.stop();
  }

  // Public methods for testing and external access
  public getWPService(): WordPressAPIService {
    return this.wpService;
  }

  public getTailwindService(): TailwindService {
    return this.tailwindService;
  }

  public getTemplateService(): TemplateService {
    return this.templateService;
  }

  public getCacheService(): CacheService {
    return this.cacheService;
  }

  public getRouteHandlers(): RouteHandlers {
    return this.routeHandlers;
  }
}

// Export the class and types
export default WordPressHeadlessWrapper;
export * from "./types";
