// Type definitions for WordPress Headless Wrapper

export interface WrapperConfig {
  wpBaseUrl?: string;
  templatesDir?: string;
  port?: number;
  cacheTimeout?: number;
  tailwind?: {
    enabled?: boolean;
    configPath?: string;
    inputPath?: string;
    outputPath?: string;
    minify?: boolean;
    watch?: boolean;
  };
}

export interface TailwindConfig {
  enabled: boolean;
  configPath: string;
  inputPath: string;
  outputPath: string;
  minify: boolean;
  watch: boolean;
}

export interface YoastSEO {
  title?: string;
  description?: string;
  keywords?: string[];
  og_title?: string;
  og_description?: string;
  og_image?: Array<{ url: string; width?: number; height?: number }>;
  canonical?: string;
  schema?: Record<string, any>;
}

export interface WPContent {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt: { rendered: string };
  date: string;
  author: number;
  featured_media: number;
  yoast_head_json?: YoastSEO;
  type: "post" | "page";
  _embedded?: {
    author?: Array<{ name: string; id: number }>;
    "wp:featuredmedia"?: Array<{ source_url: string; alt_text: string }>;
  };
}

export interface MenuItem {
  id: number;
  title: { rendered: string };
  url: string;
  child_items?: MenuItem[];
  classes?: string[];
  target?: string;
}

export interface MenuResponse {
  items: MenuItem[];
}

export interface SearchResult {
  id: number;
  title: string;
  url: string;
  type: string;
  subtype: string;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  totalPages: number;
}

export interface ArchiveData {
  name: string;
  description: string;
  posts: WPContent[];
}

export interface CacheItem {
  data: string;
  timestamp: number;
}

export interface TemplateData {
  content?: WPContent | WPContent[];
  slug?: string;
  query?: string;
  results?: SearchResponse;
  archive?: ArchiveData;
  request?: any; // Express Request type
  page?: number;
}
