import { RouteHandlers } from "../src/routes/route-handlers";
import { WordPressAPIService } from "../src/services/wordpress-api";
import { TemplateService } from "../src/services/template-service";
import { CacheService } from "../src/services/cache-service";
import { TailwindService } from "../src/services/tailwind-service";
import { Request, Response } from "express";

// Mock all services
jest.mock("../src/services/wordpress-api");
jest.mock("../src/services/template-service");
jest.mock("../src/services/cache-service");
jest.mock("../src/services/tailwind-service");

const MockWordPressAPIService = WordPressAPIService as jest.MockedClass<
  typeof WordPressAPIService
>;
const MockTemplateService = TemplateService as jest.MockedClass<
  typeof TemplateService
>;
const MockCacheService = CacheService as jest.MockedClass<typeof CacheService>;
const MockTailwindService = TailwindService as jest.MockedClass<
  typeof TailwindService
>;

describe("RouteHandlers", () => {
  let routeHandlers: RouteHandlers;
  let mockWpService: jest.Mocked<WordPressAPIService>;
  let mockTemplateService: jest.Mocked<TemplateService>;
  let mockCacheService: jest.Mocked<CacheService>;
  let mockTailwindService: jest.Mocked<TailwindService>;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    // Create mock instances
    mockWpService = new MockWordPressAPIService(
      "https://example.com"
    ) as jest.Mocked<WordPressAPIService>;
    mockTemplateService = new MockTemplateService(
      "./templates",
      mockWpService,
      true
    ) as jest.Mocked<TemplateService>;
    mockCacheService = new MockCacheService(
      300000
    ) as jest.Mocked<CacheService>;
    mockTailwindService = new MockTailwindService(
      {} as any
    ) as jest.Mocked<TailwindService>;

    // Create route handlers instance
    routeHandlers = new RouteHandlers(
      mockWpService,
      mockTemplateService,
      mockCacheService,
      mockTailwindService
    );

    // Setup mock request and response
    mockRequest = {
      params: {},
      query: {},
      path: "/",
      originalUrl: "/",
      protocol: "http",
      get: jest.fn().mockReturnValue("localhost:3000"),
    };

    mockResponse = {
      send: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      redirect: jest.fn(),
      set: jest.fn().mockReturnThis(),
      type: jest.fn().mockReturnThis(),
    };

    jest.clearAllMocks();
  });

  describe("handlePage", () => {
    it("should handle home page request", async () => {
      const mockPosts = [
        {
          id: 1,
          slug: "post-1",
          title: { rendered: "Post 1" },
          content: { rendered: "Content 1" },
          excerpt: { rendered: "Excerpt 1" },
          date: "2023-01-01T00:00:00Z",
          author: 1,
          featured_media: 0,
          type: "post" as const,
        },
      ];

      mockWpService.getPosts.mockResolvedValue(mockPosts);
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Home page</html>"
      );

      await routeHandlers.handlePage(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getPosts).toHaveBeenCalled();
      expect(mockTemplateService.renderTemplate).toHaveBeenCalledWith(
        "index.html",
        {
          content: mockPosts,
          slug: "home",
          request: mockRequest,
        }
      );
      expect(mockCacheService.set).toHaveBeenCalledWith(
        "/",
        "<html>Home page</html>"
      );
      expect(mockResponse.send).toHaveBeenCalledWith("<html>Home page</html>");
    });

    it("should handle single post request", async () => {
      const mockPost = {
        id: 1,
        slug: "test-post",
        title: { rendered: "Test Post" },
        content: { rendered: "Test content" },
        excerpt: { rendered: "Test excerpt" },
        date: "2023-01-01T00:00:00Z",
        author: 1,
        featured_media: 0,
        type: "post" as const,
      };

      mockRequest.params = { slug: "test-post" };
      mockWpService.getContent.mockResolvedValue(mockPost);
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Post page</html>"
      );

      await routeHandlers.handlePage(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getContent).toHaveBeenCalledWith("test-post");
      expect(mockTemplateService.renderTemplate).toHaveBeenCalledWith(
        "single.html",
        {
          content: mockPost,
          slug: "test-post",
          request: mockRequest,
        }
      );
    });

    it("should handle single page request", async () => {
      const mockPage = {
        id: 1,
        slug: "test-page",
        title: { rendered: "Test Page" },
        content: { rendered: "Test content" },
        excerpt: { rendered: "Test excerpt" },
        date: "2023-01-01T00:00:00Z",
        author: 1,
        featured_media: 0,
        type: "page" as const,
      };

      mockRequest.params = { slug: "test-page" };
      mockWpService.getContent.mockResolvedValue(mockPage);
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Page content</html>"
      );

      await routeHandlers.handlePage(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockTemplateService.renderTemplate).toHaveBeenCalledWith(
        "page.html",
        {
          content: mockPage,
          slug: "test-page",
          request: mockRequest,
        }
      );
    });

    it("should handle errors gracefully", async () => {
      mockWpService.getPosts.mockRejectedValue(new Error("API Error"));
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Error page</html>"
      );

      await routeHandlers.handlePage(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockTemplateService.renderTemplate).toHaveBeenCalledWith(
        "404.html",
        {
          request: mockRequest,
        }
      );
    });
  });

  describe("handleSearch", () => {
    it("should handle search request with results", async () => {
      const mockResults = {
        results: [
          {
            id: 1,
            title: "Search Result",
            url: "/result",
            type: "post",
            subtype: "post",
          },
        ],
        total: 1,
        totalPages: 1,
      };

      mockRequest.query = { s: "test query" };
      mockWpService.searchContent.mockResolvedValue(mockResults);
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Search results</html>"
      );

      await routeHandlers.handleSearch(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.searchContent).toHaveBeenCalledWith("test query", 1);
      expect(mockTemplateService.renderTemplate).toHaveBeenCalledWith(
        "search.html",
        {
          query: "test query",
          results: mockResults,
          page: 1,
          request: mockRequest,
        }
      );
    });

    it("should redirect to home when no query provided", async () => {
      mockRequest.query = {};

      await routeHandlers.handleSearch(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.redirect).toHaveBeenCalledWith("/");
    });

    it("should handle search with pagination", async () => {
      mockRequest.query = { s: "test", page: "2" };
      mockWpService.searchContent.mockResolvedValue({
        results: [],
        total: 0,
        totalPages: 0,
      });
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Search results</html>"
      );

      await routeHandlers.handleSearch(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.searchContent).toHaveBeenCalledWith("test", 2);
    });
  });

  describe("handleArchive", () => {
    it("should handle category archive", async () => {
      const mockArchive = {
        name: "Test Category",
        description: "Test description",
        posts: [],
      };

      mockRequest.params = { slug: "test-category" };
      mockRequest.path = "/category/test-category";
      mockWpService.getArchive.mockResolvedValue(mockArchive);
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Archive page</html>"
      );

      await routeHandlers.handleArchive(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getArchive).toHaveBeenCalledWith(
        "categories",
        "test-category",
        1
      );
      expect(mockTemplateService.renderTemplate).toHaveBeenCalledWith(
        "archive.html",
        {
          archive: mockArchive,
          slug: "test-category",
          page: 1,
          request: mockRequest,
        }
      );
    });

    it("should handle tag archive", async () => {
      mockRequest.params = { slug: "test-tag" };
      mockRequest.path = "/tag/test-tag";
      mockWpService.getArchive.mockResolvedValue({
        name: "",
        description: "",
        posts: [],
      });
      mockTemplateService.renderTemplate.mockResolvedValue(
        "<html>Archive page</html>"
      );

      await routeHandlers.handleArchive(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getArchive).toHaveBeenCalledWith(
        "tags",
        "test-tag",
        1
      );
    });
  });

  describe("handleTailwindCompile", () => {
    it("should compile CSS successfully", async () => {
      mockTailwindService.compileCSS.mockResolvedValue();

      await routeHandlers.handleTailwindCompile(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockTailwindService.compileCSS).toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        message: "CSS compiled successfully",
      });
    });

    it("should handle compilation errors", async () => {
      mockTailwindService.compileCSS.mockRejectedValue(
        new Error("Compilation failed")
      );

      await routeHandlers.handleTailwindCompile(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "CSS compilation failed",
        details: "Compilation failed",
      });
    });
  });

  describe("handleTailwindStatus", () => {
    it("should return Tailwind status", async () => {
      const mockStatus = {
        enabled: true,
        cssExists: true,
        cssSize: 1024,
        lastModified: new Date(),
        config: {},
      };

      mockTailwindService.getStatus.mockResolvedValue(mockStatus);

      await routeHandlers.handleTailwindStatus(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockTailwindService.getStatus).toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith(mockStatus);
    });

    it("should handle status errors", async () => {
      mockTailwindService.getStatus.mockRejectedValue(
        new Error("Status error")
      );

      await routeHandlers.handleTailwindStatus(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Failed to get Tailwind status",
      });
    });
  });

  describe("handleTailwindCSS", () => {
    it("should serve CSS content", async () => {
      const mockCSS = "body { color: red; }";
      mockTailwindService.getCSS.mockResolvedValue(mockCSS);

      await routeHandlers.handleTailwindCSS(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockTailwindService.getCSS).toHaveBeenCalled();
      expect(mockResponse.type).toHaveBeenCalledWith("text/css");
      expect(mockResponse.send).toHaveBeenCalledWith(mockCSS);
    });

    it("should handle CSS not found", async () => {
      mockTailwindService.getCSS.mockRejectedValue(new Error("CSS not found"));

      await routeHandlers.handleTailwindCSS(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.send).toHaveBeenCalledWith("CSS not found");
    });
  });

  describe("handleAPIRequest", () => {
    it("should handle posts API request", async () => {
      const mockPosts = [{ id: 1, title: { rendered: "Post 1" } }];
      mockRequest.query = { page: "1", per_page: "10" };
      mockWpService.getAPIResponse.mockResolvedValue(mockPosts);

      await routeHandlers.handleAPIRequest(
        "posts",
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getAPIResponse).toHaveBeenCalledWith("posts", 1, 10);
      expect(mockResponse.json).toHaveBeenCalledWith(mockPosts);
    });

    it("should handle pages API request", async () => {
      const mockPages = [{ id: 1, title: { rendered: "Page 1" } }];
      mockWpService.getAPIResponse.mockResolvedValue(mockPages);

      await routeHandlers.handleAPIRequest(
        "pages",
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getAPIResponse).toHaveBeenCalledWith("pages", 1, 10);
      expect(mockResponse.json).toHaveBeenCalledWith(mockPages);
    });

    it("should handle API errors", async () => {
      mockWpService.getAPIResponse.mockRejectedValue(new Error("API Error"));

      await routeHandlers.handleAPIRequest(
        "posts",
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Failed to fetch posts",
      });
    });
  });

  describe("handleMenuRequest", () => {
    it("should return menu items", async () => {
      const mockMenu = [{ id: 1, title: { rendered: "Home" }, url: "/" }];

      mockRequest.params = { slug: "main-menu" };
      mockWpService.getMenu.mockResolvedValue(mockMenu);

      await routeHandlers.handleMenuRequest(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.getMenu).toHaveBeenCalledWith("main-menu");
      expect(mockResponse.json).toHaveBeenCalledWith({ items: mockMenu });
    });

    it("should handle menu errors", async () => {
      mockRequest.params = { slug: "main-menu" };
      mockWpService.getMenu.mockRejectedValue(new Error("Menu error"));

      await routeHandlers.handleMenuRequest(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Failed to fetch menu",
      });
    });
  });

  describe("handleRedirectToWP", () => {
    it("should redirect to WordPress successfully", async () => {
      const mockWpResponse = {
        data: "<html>WordPress content</html>",
        contentType: "text/html",
      };

      mockRequest.path = "/sitemap.xml";
      mockWpService.redirectToWP.mockResolvedValue(mockWpResponse);

      await routeHandlers.handleRedirectToWP(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockWpService.redirectToWP).toHaveBeenCalledWith("/sitemap.xml");
      expect(mockResponse.set).toHaveBeenCalledWith(
        "Content-Type",
        "text/html"
      );
      expect(mockResponse.send).toHaveBeenCalledWith(
        "<html>WordPress content</html>"
      );
    });

    it("should handle redirect errors", async () => {
      mockRequest.path = "/robots.txt";
      mockWpService.redirectToWP.mockRejectedValue(
        new Error("Redirect failed")
      );

      await routeHandlers.handleRedirectToWP(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.send).toHaveBeenCalledWith("Not found");
    });
  });
});
