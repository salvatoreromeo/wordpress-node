import { TemplateService } from "../src/services/template-service";
import { WordPressAPIService } from "../src/services/wordpress-api";
import { WPContent, MenuItem } from "../src/types";
import fs from "fs/promises";
import path from "path";

// Mock fs
jest.mock("fs/promises");
const mockedFs = fs as jest.Mocked<typeof fs>;

// Mock WordPressAPIService
jest.mock("../src/services/wordpress-api");
const MockWordPressAPIService = WordPressAPIService as jest.MockedClass<
  typeof WordPressAPIService
>;

describe("TemplateService", () => {
  let templateService: TemplateService;
  let mockWpService: jest.Mocked<WordPressAPIService>;
  const mockContent: WPContent = {
    id: 1,
    slug: "test-post",
    title: { rendered: "Test Post" },
    content: { rendered: "<p>Test content</p>" },
    excerpt: { rendered: "Test excerpt" },
    date: "2023-01-01T00:00:00Z",
    author: 1,
    featured_media: 0,
    type: "post",
    _embedded: {
      author: [{ name: "John Doe", id: 1 }],
      "wp:featuredmedia": [
        {
          source_url: "https://example.com/image.jpg",
          alt_text: "Test image",
        },
      ],
    },
  };

  beforeEach(() => {
    mockWpService = new MockWordPressAPIService(
      "https://example.com"
    ) as jest.Mocked<WordPressAPIService>;
    templateService = new TemplateService("./templates", mockWpService, true);
    jest.clearAllMocks();
  });

  describe("renderTemplate", () => {
    it("should render template with basic content", async () => {
      const mockTemplate =
        "<h1>{{CONTENT_TITLE}}</h1><div>{{CONTENT_BODY}}</div>";

      mockedFs.readFile.mockResolvedValue(mockTemplate);
      mockWpService.getMenu.mockResolvedValue([]);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {
          protocol: "http",
          get: () => "localhost:3000",
          originalUrl: "/test",
        } as any,
      });

      expect(result).toContain("<h1>Test Post</h1>");
      expect(result).toContain("<div><p>Test content</p></div>");
    });

    it("should handle partial includes", async () => {
      const mockTemplate =
        "<header>{{_header.html}}</header><main>{{CONTENT_BODY}}</main>";
      const mockHeader = "<nav>Navigation</nav>";

      mockedFs.readFile
        .mockResolvedValueOnce(mockTemplate)
        .mockResolvedValueOnce(mockHeader);

      mockWpService.getMenu.mockResolvedValue([]);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {
          protocol: "http",
          get: () => "localhost:3000",
          originalUrl: "/test",
        } as any,
      });

      expect(result).toContain("<header><nav>Navigation</nav></header>");
      expect(mockedFs.readFile).toHaveBeenCalledWith(
        path.join("./templates", "_header.html"),
        "utf8"
      );
    });

    it("should handle missing partials gracefully", async () => {
      const mockTemplate = "<header>{{_missing.html}}</header>";

      mockedFs.readFile
        .mockResolvedValueOnce(mockTemplate)
        .mockRejectedValueOnce(new Error("File not found"));

      mockWpService.getMenu.mockResolvedValue([]);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {
          protocol: "http",
          get: () => "localhost:3000",
          originalUrl: "/test",
        } as any,
      });

      expect(result).toContain("<!-- Partial _missing.html not found -->");
    });
  });

  describe("content rendering helpers", () => {
    beforeEach(() => {
      mockWpService.getMenu.mockResolvedValue([]);
    });

    it("should render content title correctly", async () => {
      const mockTemplate = "{{CONTENT_TITLE}}";
      mockedFs.readFile.mockResolvedValue(mockTemplate);
      mockWpService.getMenu.mockResolvedValue([]);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {} as any,
      });

      console.log("Template result:", result);
      console.log("Mock content:", mockContent);
      console.log("Mock template:", mockTemplate);

      expect(result).toBe("Test Post");
      expect(mockedFs.readFile).toHaveBeenCalledWith(
        path.join("./templates", "test.html"),
        "utf8"
      );
    });

    it("should render content body correctly", async () => {
      const mockTemplate = "{{CONTENT_BODY}}";
      mockedFs.readFile.mockResolvedValue(mockTemplate);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {} as any,
      });

      expect(result).toBe("<p>Test content</p>");
    });

    it("should render content author correctly", async () => {
      const mockTemplate = "{{CONTENT_AUTHOR}}";
      mockedFs.readFile.mockResolvedValue(mockTemplate);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {} as any,
      });

      expect(result).toBe("John Doe");
    });

    it("should render featured image correctly", async () => {
      const mockTemplate = "{{CONTENT_FEATURED_IMAGE}}";
      mockedFs.readFile.mockResolvedValue(mockTemplate);

      const result = await templateService.renderTemplate("test.html", {
        content: mockContent,
        request: {} as any,
      });

      expect(result).toBe("https://example.com/image.jpg");
    });
  });

  describe("menu rendering", () => {
    it("should render menu correctly", async () => {
      const mockMenu: MenuItem[] = [
        {
          id: 1,
          title: { rendered: "Home" },
          url: "/",
          classes: ["menu-item"],
          target: "",
        },
        {
          id: 2,
          title: { rendered: "About" },
          url: "/about",
          classes: ["menu-item"],
          target: "",
          child_items: [
            {
              id: 3,
              title: { rendered: "Team" },
              url: "/about/team",
              classes: ["submenu-item"],
              target: "",
            },
          ],
        },
      ];

      const mockTemplate = "{{MAIN_MENU}}";
      mockedFs.readFile.mockResolvedValue(mockTemplate);
      mockWpService.getMenu.mockImplementation((menuName: string) => {
        if (menuName === "main-menu") {
          return Promise.resolve(mockMenu);
        }
        return Promise.resolve([]);
      });

      const result = await templateService.renderTemplate("test.html", {
        content: {
          title: { rendered: "Test" },
          content: { rendered: "Content" },
          excerpt: { rendered: "Test excerpt" },
        } as WPContent,
        request: {} as any,
      });

      expect(result).toContain('<ul class="menu ">');
      expect(result).toContain('<a href="/">Home</a>');
      expect(result).toContain('<a href="/about">About</a>');
      expect(result).toContain('<ul class="submenu">');
      expect(result).toContain('<a href="/about/team">Team</a>');
    });
  });

  describe("search results rendering", () => {
    it("should render search results correctly", async () => {
      const mockTemplate = "{{SEARCH_RESULTS}}";
      const mockResults = {
        results: [
          {
            id: 1,
            title: "Test Result 1",
            url: "/test1",
            type: "post",
            subtype: "post",
          },
          {
            id: 2,
            title: "Test Result 2",
            url: "/test2",
            type: "page",
            subtype: "page",
          },
        ],
        total: 2,
        totalPages: 1,
      };

      mockedFs.readFile.mockResolvedValue(mockTemplate);
      mockWpService.getMenu.mockResolvedValue([]);

      const result = await templateService.renderTemplate("test.html", {
        results: mockResults,
        request: {} as any,
      });

      expect(result).toContain('<article class="search-result">');
      expect(result).toContain('<a href="/test1">Test Result 1</a>');
      expect(result).toContain('<a href="/test2">Test Result 2</a>');
      expect(result).toContain("Type: post");
      expect(result).toContain("Type: page");
    });

    it("should render no results message when empty", async () => {
      const mockTemplate = "{{SEARCH_RESULTS}}";
      const mockResults = { results: [], total: 0, totalPages: 0 };

      mockedFs.readFile.mockResolvedValue(mockTemplate);
      mockWpService.getMenu.mockResolvedValue([]);

      const result = await templateService.renderTemplate("test.html", {
        results: mockResults,
        request: {} as any,
      });

      expect(result).toContain(
        '<div class="no-results">No results found.</div>'
      );
    });
  });

  describe("error handling", () => {
    it("should render error page when template not found", async () => {
      mockedFs.readFile.mockRejectedValue(new Error("Template not found"));

      const result = await templateService.renderTemplate("missing.html", {
        content: {
          title: { rendered: "Test" },
          content: { rendered: "Content" },
        } as WPContent,
        request: {} as any,
      });

      expect(result).toContain("Something went wrong");
      expect(result).toContain("Template not found");
    });
  });
});
