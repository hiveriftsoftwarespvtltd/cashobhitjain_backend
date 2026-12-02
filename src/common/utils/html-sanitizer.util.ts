import sanitizeHtml from 'sanitize-html';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'pre',
  'code',
  'figure',
  'figcaption',
  'span',
  'div',
];

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/<[^>]*>/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * If contentEditable wrapped pasted HTML markup inside <div>...&lt;h2&gt;...</div>,
 * unescape those encoded tags before running strict XSS sanitization.
 */
function normalizeEscapedHtmlFromEditor(raw: string): string {
  const hasEscapedBlockTags =
    /&lt;\/?(h[1-6]|p|ul|ol|li|blockquote|table|thead|tbody|tr|th|td|strong|em|a|hr|figure)\b/i.test(
      raw,
    );
  const hasRealContentTags =
    /<(h[1-6]|ul|ol|blockquote|table)\b/i.test(raw);

  if (!hasEscapedBlockTags || hasRealContentTags) {
    return raw;
  }

  return raw
    .replace(/<\/div>\s*<div>/gi, '\n')
    .replace(/<\/?div[^>]*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?p[^>]*>/gi, '\n')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Sanitizes rich-text HTML content to prevent XSS attacks while preserving
 * semantic formatting, tables, images with alt text, and internal/external links.
 */
export function sanitizeRichTextHtml(rawContent: string): string {
  if (!rawContent || typeof rawContent !== 'string') return '';

  const trimmed = normalizeEscapedHtmlFromEditor(rawContent.trim()).trim();
  const hasHtmlTags = /<\/?[a-z][\s\S]*>/i.test(trimmed);

  // Convert plain text paragraphs (from legacy posts) into semantic <p> tags
  const normalizedInput = hasHtmlTags
    ? trimmed
    : trimmed
        .split(/\n{2,}/)
        .map((para) => `<p>${escapeBasicHtml(para).replace(/\n/g, '<br />')}</p>`)
        .join('\n');

  const cleaned = sanitizeHtml(normalizedInput, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      h1: ['id'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id'],
      th: ['colspan', 'rowspan', 'scope'],
      td: ['colspan', 'rowspan'],
      '*': ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = (attribs.href || '').trim();
        const isExternal =
          href.startsWith('http://') || href.startsWith('https://');
        if (isExternal && !href.includes('cashobhitjain.com')) {
          return {
            tagName,
            attribs: {
              ...attribs,
              target: attribs.target || '_blank',
              rel: 'noopener noreferrer',
            },
          };
        }
        return { tagName, attribs };
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          loading: attribs.loading || 'lazy',
        },
      }),
    },
  });

  return injectHeadingIds(cleaned).html;
}

function escapeBasicHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Extracts Table of Contents (H2 and H3 headings) and injects unique anchor IDs.
 */
export function injectHeadingIds(html: string): {
  html: string;
  tableOfContents: TocItem[];
} {
  const tableOfContents: TocItem[] = [];
  const usedIds = new Set<string>();

  const updatedHtml = html.replace(
    /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (_match, tag: string, attrs: string, innerHtml: string) => {
      const level = (tag.toLowerCase() === 'h2' ? 2 : 3) as 2 | 3;
      const plainText = innerHtml.replace(/<[^>]*>/g, '').trim();
      if (!plainText) {
        return `<${tag}${attrs}>${innerHtml}</${tag}>`;
      }

      const existingIdMatch = attrs.match(/\bid=["']([^"']+)["']/i);
      let id = existingIdMatch?.[1] || slugifyText(plainText) || `section-${tableOfContents.length + 1}`;
      let suffix = 2;
      const baseId = id;
      while (usedIds.has(id)) {
        id = `${baseId}-${suffix++}`;
      }
      usedIds.add(id);

      tableOfContents.push({ id, text: plainText, level });

      const cleanedAttrs = attrs.replace(/\s*\bid=["'][^"']*["']/gi, '');
      return `<${tag.toLowerCase()} id="${id}"${cleanedAttrs}>${innerHtml}</${tag.toLowerCase()}>`;
    },
  );

  return { html: updatedHtml, tableOfContents };
}

export function stripHtmlToText(html: string): string {
  return (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function calculateReadingStats(htmlOrText: string): {
  wordCount: number;
  readingTimeMinutes: number;
  readTime: string;
} {
  const plainText = stripHtmlToText(htmlOrText);
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
  return {
    wordCount,
    readingTimeMinutes,
    readTime: `${readingTimeMinutes} min read`,
  };
}
