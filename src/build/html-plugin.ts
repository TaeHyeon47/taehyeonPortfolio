// Injects the prerendered landing, text resume and meta tags into index.html at build/dev time,
// so the content is real HTML (SEO, no-JS, screen readers) and comes from src/content/resume.ko.ts.
import type { Plugin } from 'vite';
import { renderLandingHtml, renderMetaHtml, renderResumeHtml } from '../ui/render-resume.ts';

export function resumeHtmlPlugin(): Plugin {
  return {
    name: 'resume-html',
    transformIndexHtml(html) {
      return html
        .replace('<!--app:meta-->', renderMetaHtml())
        .replace('<!--app:landing-->', renderLandingHtml())
        .replace('<!--app:resume-->', renderResumeHtml());
    },
  };
}
