import { WPContent, SearchResponse, ArchiveData, MenuItem } from "../types";

export class WordPressAPIService {
  private wpBaseUrl: string;

  constructor(wpBaseUrl: string) {
    this.wpBaseUrl = wpBaseUrl;
  }

  async getContent(slug: string): Promise<WPContent | null> {
    try {
      // Try as page first
      let response = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/pages?slug=${slug}&_embed=1`
      );
      let data = await response.json();
      if (data.length > 0) {
        return { ...data[0], type: "page" };
      }

      // Try as post
      response = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/posts?slug=${slug}&_embed=1`
      );
      data = await response.json();
      if (data.length > 0) {
        return { ...data[0], type: "post" };
      }

      return null;
    } catch (error) {
      console.error("WP content fetch error:", error);
      return null;
    }
  }

  async getPosts(page: number = 1, perPage: number = 10): Promise<WPContent[]> {
    try {
      const response = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/posts?page=${page}&per_page=${perPage}&_embed=1`
      );
      return (await response.json()).map((post) => ({
        ...post,
        type: "post" as const,
      }));
    } catch (error) {
      console.error("WP posts fetch error:", error);
      return [];
    }
  }

  async searchContent(
    query: string,
    page: number = 1
  ): Promise<SearchResponse> {
    try {
      const response = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/search?search=${encodeURIComponent(
          query
        )}&page=${page}&per_page=10&_embed=1`
      );

      return {
        results: await response.json(),
        total: parseInt(response.headers["x-wp-total"] || "0"),
        totalPages: parseInt(response.headers["x-wp-totalpages"] || "0"),
      };
    } catch (error) {
      console.error("WP search error:", error);
      return { results: [], total: 0, totalPages: 0 };
    }
  }

  async getArchive(
    type: string,
    slug: string,
    page: number = 1
  ): Promise<ArchiveData> {
    try {
      // Get category/tag info
      const termResponse = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/${type}?slug=${slug}`
      );
      const termData = await termResponse.json();

      if (termData.length === 0) {
        throw new Error(`${type} not found: ${slug}`);
      }

      const term = termData[0];

      // Get posts for this term
      const postsResponse = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/posts?${type}=${term.id}&page=${page}&per_page=10&_embed=1`
      );

      return {
        name: term.name,
        description: term.description || "",
        posts: (await postsResponse.json()).map((post) => ({
          ...post,
          type: "post" as const,
        })),
      };
    } catch (error) {
      console.error("WP archive fetch error:", error);
      return { name: "", description: "", posts: [] };
    }
  }

  async getMenu(slug: string): Promise<MenuItem[]> {
    try {
      const response = await fetch(
        `${this.wpBaseUrl}/wp-json/wp-api-menus/v2/menus/${slug}`
      );
      const data = await response.json();
      return data.items || [];
    } catch (error) {
      console.error(`Menu fetch error for ${slug}:`, error);
      return [];
    }
  }

  async getAPIResponse(
    type: "posts" | "pages",
    page: number = 1,
    perPage: number = 10
  ): Promise<any> {
    try {
      const response = await fetch(
        `${this.wpBaseUrl}/wp-json/wp/v2/${type}?page=${page}&per_page=${perPage}&_embed=1`
      );
      return await response.json();
    } catch (error) {
      console.error(`API ${type} error:`, error);
      throw error;
    }
  }

  async redirectToWP(
    path: string
  ): Promise<{ data: string; contentType: string }> {
    const wpUrl = `${this.wpBaseUrl}${path}`;
    try {
      const response = await fetch(wpUrl);
      const data = await response.text();
      return {
        data,
        contentType: response.headers.get("content-type") || "text/html",
      };
    } catch (error) {
      console.error("WP redirect error:", error);
      throw error;
    }
  }
}
