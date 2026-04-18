import js from "@eslint/js";

export default [
  {
    // Ignore test files, scripts, and generated directories
    ignores: [
      "tests/",
      "scripts/",
      "src/scripts/",
      "node_modules/",
      "coverage/",
      "dist/",
      "liff/js/",
    ],
  },
  {
    files: ["src/**/*.js", "server.js"],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        // Node.js core globals
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
        global: "readonly",
        // Timers
        setTimeout: "readonly",
        clearTimeout: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly",
        setImmediate: "readonly",
        clearImmediate: "readonly",
        // Web-compat globals available in Node 18+
        fetch: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
        AbortController: "readonly",
        AbortSignal: "readonly",
        FormData: "readonly",
        Request: "readonly",
        Response: "readonly",
        Headers: "readonly",
        TextEncoder: "readonly",
        TextDecoder: "readonly",
        ReadableStream: "readonly",
        Blob: "readonly",
        File: "readonly",
        crypto: "readonly",
        // Node 20+ built-in
        structuredClone: "readonly",
      },
    },
    rules: {
      // --- Warnings: pre-existing debt, tighten incrementally ---
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-console": "warn",
      "require-await": "warn",
      // Disable recommended rules that generate too much noise on existing code
      "no-useless-catch": "warn",
      "no-return-await": "warn",

      // --- Errors: enforced on all new code ---
      "no-var": "error",
      "prefer-const": "error",
      "eqeqeq": ["error", "always"],
    },
  },
];
