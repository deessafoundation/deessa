import "server-only"
import sanitizeHtml from "sanitize-html"

export function sanitizeNewsletterContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "h1", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a", "img", "table", "thead", "tbody", "tr", "td", "th", "div", "span", "hr"],
    allowedAttributes: {
      a: ["href", "title"], img: ["src", "alt", "width", "height"],
      table: ["role", "width", "cellpadding", "cellspacing"], td: ["colspan", "rowspan", "align"], th: ["colspan", "rowspan", "scope"],
      "*": ["style"],
    },
    allowedSchemes: ["https", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-f]{3,8}$/i], "background-color": [/^#[0-9a-f]{3,8}$/i],
        "text-align": [/^(left|right|center)$/], "font-weight": [/^(normal|bold|[1-9]00)$/],
        "font-size": [/^\d{1,2}(px|pt)$/], "line-height": [/^[12](\.\d+)?$/],
        padding: [/^[\d\s.px%]+$/], margin: [/^[\d\s.px%]+$/],
        width: [/^\d+(px|%)$/], "max-width": [/^\d+(px|%)$/], height: [/^(auto|\d+px)$/],
      },
    },
  })
}
