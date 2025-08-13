import { WordPressHeadlessWrapper } from "./wordpress-headless-wrapper";

const wrapper = new WordPressHeadlessWrapper({
  wpBaseUrl: "http://127.0.0.1:8090",
  templatesDir: "./templates",
  port: 3003,
  cacheTimeout: 1,
  tailwind: {
    enabled: true,
    configPath: "./tailwind.config.js",
    inputPath: "./templates/input.css",
    outputPath: "./public/styles/main.css",
    minify: process.env.NODE_ENV === "production",
    watch: process.env.NODE_ENV === "development",
  },
});

wrapper.start();
