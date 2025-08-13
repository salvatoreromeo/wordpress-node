import { WordPressAPIService } from "../src/services/wordpress-api";
import { WPContent, SearchResponse, ArchiveData, MenuItem } from "../src/types";

// Mock fetch for testing
global.fetch = jest.fn();

describe("WordPressAPIService", () => {
  let wpService: WordPressAPIService;
  const mockWpUrl = "https://example.com";

  beforeEach(() => {
    wpService = new WordPressAPIService(mockWpUrl);
    (fetch as jest.Mock).mockClear();
  });

  describe("getContent", () => {
    it("should fetch page content successfully", async () => {
      const mockPage = {
        id: 1,
        slug: "test-page",
        title: { rendered: "Test Page" },
        content: { rendered: "<p>Test content</p>" },
        excerpt: { rendered: "Test excerpt" },
        date: "2023-01-01T00:00:00Z",
        author: 1,
        featured_media: 0,
        type: "page",
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        json: () => Promise.resolve([mockPage]),
      });

      const result = await wpService.getContent("test-page");

      expect(result).toEqual({ ...mockPage, type: "page" });
      expect(fetch).toHaveBeenCalledWith(
        `${mockWpUrl}/wp-json/wp/v2/pages?slug=test-page&_embed=1`
      );
    });

    it("should fetch post content when page not found", async () => {
      const mockPost = {
        id: 2,
        slug: "test-post",
        title: { rendered: "Test Post" },
        content: { rendered: "<p>Test content</p>" },
        excerpt: { rendered: "Test excerpt" },
        date: "2023-01-01T00:00:00Z",
        author: 1,
        featured_media: 0,
        type: "post",
      };

      (fetch as jest.Mock)
        .mockResolvedValueOnce({
          json: () => Promise.resolve([]),
        })
        .mockResolvedValueOnce({
          json: () => Promise.resolve([mockPost]),
        });

      const result = await wpService.getContent("test-post");

      expect(result).toEqual({ ...mockPost, type: "post" });
    });

    it("should return null when content not found", async () => {
      (fetch as jest.Mock)
        .mockResolvedValueOnce({
          json: () => Promise.resolve([]),
        })
        .mockResolvedValueOnce({
          json: () => Promise.resolve([]),
        });

      const result = await wpService.getContent("non-existent");

      expect(result).toBeNull();
    });
  });

  describe("getPosts", () => {
    it("should fetch posts with default pagination", async () => {
      const mockPosts = [
        {
          id: 1,
          slug: "post-1",
          title: { rendered: "Post 1" },
          content: { rendered: "<p>Content 1</p>" },
          excerpt: { rendered: "Excerpt 1" },
          date: "2023-01-01T00:00:00Z",
          author: 1,
          featured_media: 0,
        },
      ];

      (fetch as jest.Mock).mockResolvedValueOnce({
        json: () => Promise.resolve(mockPosts),
      });

      const result = await wpService.getPosts();

      expect(result).toEqual([{ ...mockPosts[0], type: "post" }]);
      expect(fetch).toHaveBeenCalledWith(
        `${mockWpUrl}/wp-json/wp/v2/posts?page=1&per_page=10&_embed=1`
      );
    });

    it("should fetch posts with custom pagination", async () => {
      const mockPosts = [];

      (fetch as jest.Mock).mockResolvedValueOnce({
        json: () => Promise.resolve(mockPosts),
      });

      await wpService.getPosts(2, 5);

      expect(fetch).toHaveBeenCalledWith(
        `${mockWpUrl}/wp-json/wp/v2/posts?page=2&per_page=5&_embed=1`
      );
    });
  });

  describe("searchContent", () => {
    it("should search content successfully", async () => {
      const mockResults = [
        {
          id: 1,
          title: "Test Result",
          url: "/test",
          type: "post",
          subtype: "post",
        },
      ];

      (fetch as jest.Mock).mockResolvedValueOnce({
        json: () => Promise.resolve(mockResults),
        headers: {
          "x-wp-total": "1",
          "x-wp-totalpages": "1",
        },
      });

      const result = await wpService.searchContent("test query");

      expect(result).toEqual({
        results: mockResults,
        total: 1,
        totalPages: 1,
      });
      expect(fetch).toHaveBeenCalledWith(
        `${mockWpUrl}/wp-json/wp/v2/search?search=test%20query&page=1&per_page=10&_embed=1`
      );
    });
  });

  describe("getMenu", () => {
    it("should fetch menu successfully", async () => {
      const mockMenu = {
        items: [
          {
            id: 1,
            title: { rendered: "Home" },
            url: "/",
            classes: ["menu-item"],
            target: "",
          },
        ],
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        json: () => Promise.resolve(mockMenu),
      });

      const result = await wpService.getMenu("main-menu");

      expect(result).toEqual(mockMenu.items);
      expect(fetch).toHaveBeenCalledWith(
        `${mockWpUrl}/wp-json/wp-api-menus/v2/menus/main-menu`
      );
    });

    it("should return empty array when menu not found", async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error("Menu not found"));

      const result = await wpService.getMenu("non-existent");

      expect(result).toEqual([]);
    });
  });
});
