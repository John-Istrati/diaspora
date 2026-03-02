import sanitizeHtml from "sanitize-html";

export const BLOG_SUBJECTS = [
  "Documente",
  "Relocare",
  "Job & Carieră",
  "Locuire",
  "Educație",
  "Sănătate",
  "Viață în diaspora",
  "Comunitate",
  "Povești personale",
  "Ghid practic",
  "Altele"
] as const;

export function sanitizeBlogHtml(input: string) {
  return sanitizeHtml(input, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "blockquote",
      "ul",
      "ol",
      "li",
      "h2",
      "h3",
      "h4",
      "a",
      "img",
      "span"
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title"],
      p: ["style"],
      span: ["style"],
      h2: ["style"],
      h3: ["style"],
      h4: ["style"],
      blockquote: ["style"]
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    parseStyleAttributes: true,
    allowedStyles: {
      "*": {
        "text-align": [/^left$/, /^right$/, /^center$/, /^justify$/],
        "font-weight": [/^\d+$/, /^bold$/],
        "font-style": [/^italic$/],
        "text-decoration": [/^underline$/, /^line-through$/]
      }
    }
  }).trim();
}

export function stripHtml(input: string) {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function estimateReadMinutesFromHtml(input: string) {
  const words = stripHtml(input).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}
