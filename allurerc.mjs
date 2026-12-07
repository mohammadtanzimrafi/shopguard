import { defineConfig } from 'allure';

/** Allure 3: no Java, and history is a plain JSONL file kept on the gh-pages branch (ADR-006). */
export default defineConfig({
  name: 'ShopGuard',
  output: './allure-report',
  historyPath: './allure-history/history.jsonl',
  plugins: {
    awesome: {
      options: {
        reportName: 'ShopGuard',
        reportLanguage: 'en',
        singleFile: false,
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
