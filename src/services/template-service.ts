import fs from "fs/promises";
import path from "path";
import {
  TemplateData,
  WPContent,
  SearchResponse,
  MenuItem,
  YoastSEO,
} from "../types";
import { WordPressAPIService } from "./wordpress-api";

export class TemplateService {
  private templatesDir: string;
  private wpService: WordPressAPIService;
  private tailwindEnabled: boolean;

  constructor(
    templatesDir: string,
    wpService: WordPressAPIService,
    tailwindEnabled: boolean = false
  ) {
    this.templatesDir = templatesDir;
    this.wpService = wpService;
    this.tailwindEnabled = tailwindEnabled;
  }

  async renderTemplate(
    templateName: string,
    data: TemplateData = {}
  ): Promise<string> {
    try {
      const templatePath = path.join(this.templatesDir, templateName);
      let html = await fs.readFile(templatePath, "utf8");

      // Load and insert partials
      html = await this.loadPartials(html);

      // Replace template tags
      html = await this.replaceTags(html, data);

      return html;
    } catch (error) {
      console.error(`Template rendering error for ${templateName}:`, error);
      return await this.renderErrorPage(error as Error);
    }
  }

  private async loadPartials(html: string): Promise<string> {
    const partialRegex = /{{(_.*\.html)}}/g;
    let match: RegExpExecArray | null;

    while ((match = partialRegex.exec(html)) !== null) {
      const partialName = match[1];
      const partialPath = path.join(this.templatesDir, partialName);

      try {
        const partialContent = await fs.readFile(partialPath, "utf8");
        html = html.replace(match[0], partialContent);
      } catch (error) {
        console.warn(
          `Partial ${partialName} not found:`,
          (error as Error).message
        );
        html = html.replace(
          match[0],
          `<!-- Partial ${partialName} not found -->`
        );
      }
    }

    return html;
  }

  private async replaceTags(
    html: string,
    data: TemplateData = {}
  ): Promise<string> {
    const { content, slug, query, results, archive, request } = data;

    // WordPress SEO data
    let seoData: YoastSEO = {};
    if (content && !Array.isArray(content) && content.yoast_head_json) {
      seoData = content.yoast_head_json;
    } else if (
      Array.isArray(content) &&
      content.length > 0 &&
      content[0].yoast_head_json
    ) {
      seoData = content[0].yoast_head_json;
    }

    // Get menu data
    const mainMenu = await this.wpService.getMenu("main-menu");
    const footerMenu = await this.wpService.getMenu("footer-menu");

    const replacements: Record<string, string> = {
      // Tailwind CSS
      TAILWIND_CSS: this.tailwindEnabled
        ? '<link rel="stylesheet" href="/styles/main.css">'
        : "",

      // SEO Tags
      SEO_TITLE: seoData.title || "Default Title",
      SEO_DESCRIPTION: seoData.description || "Default Description",
      SEO_KEYWORDS: (seoData.keywords || []).join(", "),
      SEO_OG_TITLE: seoData.og_title || seoData.title || "Default Title",
      SEO_OG_DESCRIPTION: seoData.og_description || seoData.description || "",
      SEO_OG_IMAGE: seoData.og_image?.[0]?.url || "",
      SEO_CANONICAL:
        seoData.canonical ||
        (request?.protocol && request?.get && request?.originalUrl
          ? `${request.protocol}://${request.get("host")}${request.originalUrl}`
          : ""),
      SEO_SCHEMA: seoData.schema ? JSON.stringify(seoData.schema) : "{}",

      // Content Tags
      CONTENT_TITLE: this.getContentTitle(content),
      CONTENT_BODY: this.getContentBody(content),
      CONTENT_EXCERPT: this.getContentExcerpt(content),
      CONTENT_DATE: this.getContentDate(content),
      CONTENT_AUTHOR: this.getContentAuthor(content),
      CONTENT_FEATURED_IMAGE: this.getContentFeaturedImage(content),

      // Menu Tags
      MAIN_MENU: this.renderMenu(mainMenu),
      FOOTER_MENU: this.renderMenu(footerMenu, "footer"),

      // Search Tags
      SEARCH_QUERY: query || "",
      SEARCH_RESULTS: this.renderSearchResults(results),
      SEARCH_PAGINATION: this.renderPagination(results, request),

      // Archive Tags
      ARCHIVE_TITLE: archive?.name || "",
      ARCHIVE_DESCRIPTION: archive?.description || "",
      ARCHIVE_POSTS: this.renderArchivePosts(archive?.posts),

      // Posts Loop (for home page)
      POSTS_LOOP: this.renderPostsLoop(content),

      // Site Info
      SITE_URL:
        request?.protocol && request?.get
          ? `${request.protocol}://${request.get("host")}`
          : "",
      CURRENT_URL:
        request?.protocol && request?.get && request?.originalUrl
          ? `${request.protocol}://${request.get("host")}${request.originalUrl}`
          : "",
      CURRENT_YEAR: new Date().getFullYear().toString(),
    };

    // Replace all tags
    for (const [tag, replacement] of Object.entries(replacements)) {
      const regex = new RegExp(`{{\\s*${tag}\\s*}}`, "g");
      html = html.replace(regex, replacement || "");
    }

    return html;
  }

  // Content rendering helpers
  private getContentTitle(content?: WPContent | WPContent[]): string {
    if (!content) return "";
    if (Array.isArray(content)) {
      return content.length > 0 ? content[0].title.rendered : "";
    }
    return content.title.rendered;
  }

  private getContentBody(content?: WPContent | WPContent[]): string {
    if (!content) return "";
    if (Array.isArray(content)) {
      return content.length > 0 ? content[0].content.rendered : "";
    }
    return content.content.rendered;
  }

  private getContentExcerpt(content?: WPContent | WPContent[]): string {
    if (!content) return "";
    if (Array.isArray(content)) {
      return content.length > 0 ? content[0].excerpt.rendered : "";
    }
    return content.excerpt.rendered;
  }

  private getContentDate(content?: WPContent | WPContent[]): string {
    if (!content) return "";
    if (Array.isArray(content)) {
      return content.length > 0
        ? new Date(content[0].date).toLocaleDateString()
        : "";
    }
    return new Date(content.date).toLocaleDateString();
  }

  private getContentAuthor(content?: WPContent | WPContent[]): string {
    if (!content) return "";
    const singleContent = Array.isArray(content) ? content[0] : content;
    if (!singleContent) return "";

    const author = singleContent._embedded?.author?.[0];
    return author ? author.name : "";
  }

  private getContentFeaturedImage(content?: WPContent | WPContent[]): string {
    if (!content) return "";
    const singleContent = Array.isArray(content) ? content[0] : content;
    if (!singleContent) return "";

    const media = singleContent._embedded?.["wp:featuredmedia"]?.[0];
    return media ? media.source_url : "";
  }

  private renderMenu(items: MenuItem[], className: string = ""): string {
    if (!items || items.length === 0) return "";

    const renderItems = (menuItems: MenuItem[]): string => {
      return menuItems
        .map((item) => {
          const hasChildren = item.child_items && item.child_items.length > 0;
          const classes = item.classes ? item.classes.join(" ") : "";
          const target = item.target ? ` target="${item.target}"` : "";

          let html = `<li class="${classes}${hasChildren ? " group" : ""}">`;
          html += `<a href="${item.url}"${target}>${item.title.rendered}</a>`;

          if (hasChildren) {
            html += `<ul class="submenu">${renderItems(
              item.child_items!
            )}</ul>`;
          }

          html += "</li>";
          return html;
        })
        .join("");
    };

    return `<ul class="menu ${className}">${renderItems(items)}</ul>`;
  }

  private renderSearchResults(results?: SearchResponse): string {
    if (!results || results.results.length === 0) {
      return '<div class="no-results">No results found.</div>';
    }

    return results.results
      .map(
        (result) => `
            <article class="search-result">
                <h3><a href="${result.url}">${result.title}</a></h3>
                <p class="search-meta">Type: ${result.type}</p>
            </article>
        `
      )
      .join("");
  }

  private renderPagination(results?: SearchResponse, request?: any): string {
    if (!results || !request || results.totalPages <= 1) return "";

    const currentPage = parseInt(request.query.page as string) || 1;
    const baseUrl = request.path;
    const query = { ...request.query };

    let html = '<div class="pagination">';

    // Previous page
    if (currentPage > 1) {
      query.page = (currentPage - 1).toString();
      const prevUrl = `${baseUrl}?${new URLSearchParams(
        query as Record<string, string>
      )}`;
      html += `<a href="${prevUrl}" class="prev">&laquo; Previous</a>`;
    }

    // Page numbers
    for (
      let i = Math.max(1, currentPage - 2);
      i <= Math.min(results.totalPages, currentPage + 2);
      i++
    ) {
      if (i === currentPage) {
        html += `<span class="current">${i}</span>`;
      } else {
        query.page = i.toString();
        const pageUrl = `${baseUrl}?${new URLSearchParams(
          query as Record<string, string>
        )}`;
        html += `<a href="${pageUrl}">${i}</a>`;
      }
    }

    // Next page
    if (currentPage < results.totalPages) {
      query.page = (currentPage + 1).toString();
      const nextUrl = `${baseUrl}?${new URLSearchParams(
        query as Record<string, string>
      )}`;
      html += `<a href="${nextUrl}" class="next">Next &raquo;</a>`;
    }

    html += "</div>";
    return html;
  }

  private renderArchivePosts(posts?: WPContent[]): string {
    if (!posts || posts.length === 0) {
      return '<div class="no-posts">No posts found.</div>';
    }

    return posts
      .map(
        (post) => `
            <article class="archive-post">
                <h2><a href="/${post.slug}">${post.title.rendered}</a></h2>
                <div class="post-meta">
                    <time datetime="${post.date}">${new Date(
          post.date
        ).toLocaleDateString()}</time>
                </div>
                <div class="post-excerpt">${post.excerpt.rendered}</div>
            </article>
        `
      )
      .join("");
  }

  private renderPostsLoop(content?: WPContent | WPContent[]): string {
    if (!content) return "";

    const posts = Array.isArray(content) ? content : [content];

    return posts
      .map(
        (post) => `
            <article class="post">
                <h2><a href="/${post.slug}">${post.title.rendered}</a></h2>
                <div class="post-meta">
                    <time datetime="${post.date}">${new Date(
          post.date
        ).toLocaleDateString()}</time>
                    ${
                      this.getContentAuthor(post)
                        ? `<span class="author">by ${this.getContentAuthor(
                            post
                          )}</span>`
                        : ""
                    }
                </div>
                <div class="post-content">${post.content.rendered}</div>
            </article>
        `
      )
      .join("");
  }

  private async renderErrorPage(error: Error): Promise<string> {
    try {
      const errorTemplate = path.join(this.templatesDir, "404.html");
      let html = await fs.readFile(errorTemplate, "utf8");

      html = html.replace(/{{ERROR_MESSAGE}}/g, error.message);
      html = html.replace(
        /{{ERROR_STACK}}/g,
        process.env.NODE_ENV === "development" ? error.stack || "" : ""
      );
      html = html.replace(
        /{{TAILWIND_CSS}}/g,
        this.tailwindEnabled
          ? '<link rel="stylesheet" href="/styles/main.css">'
          : ""
      );

      return html;
    } catch {
      return `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Error</title>
                    ${
                      this.tailwindEnabled
                        ? '<link rel="stylesheet" href="/styles/main.css">'
                        : ""
                    }
                </head>
                <body class="bg-gray-100 min-h-screen flex items-center justify-center">
                    <div class="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
                        <h1 class="text-2xl font-bold text-red-600 mb-4">Something went wrong</h1>
                        <p class="text-gray-700">${error.message}</p>
                    </div>
                </body>
                </html>
            `;
    }
  }
}
