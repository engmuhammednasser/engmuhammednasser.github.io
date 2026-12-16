// Focuses the EN/AR homepages on one message and one way to start (the email form).
// Idempotent: every change checks for its own marker or new text before applying.
import fs from "node:fs";

const pages = {
  en: {
    file: "index.html",
    oldH1: "WordPress &amp; WooCommerce Developer for Custom Stores, Plugins &amp; Laravel Systems.",
    newH1: "Arabic &amp; English WooCommerce stores and custom WordPress &amp; Laravel systems, built around how your business sells.",
    contact: "/contact/",
    dupHeading: "What Do You Need Built?",
    proof: [
      ["8+ years", "WordPress &amp; WooCommerce"],
      ["46 projects", "in the portfolio below"],
      ["Arabic + English", "real RTL, not a mirrored copy"],
      ["Laravel", "dashboards, APIs and integrations"],
    ],
    finalNote: "Prefer email? Use the short form on the contact page; WhatsApp stays available.",
  },
  ar: {
    file: "ar/index.html",
    oldH1: "مطوّر وردبريس وووكومرس ببني مواقع، متاجر، إضافات، ثيمز، وأنظمة Backend مخصصة.",
    newH1: "متاجر ووكومرس عربي وإنجليزي، وأنظمة وردبريس ولارافيل مخصصة، مبنية على طريقة شغل البيزنس بتاعك.",
    contact: "/ar/contact/",
    dupHeading: "ما الذي تريد بناءه؟",
    proof: [
      ["+8 سنوات", "وردبريس وووكومرس"],
      ["46 مشروع", "في معرض الأعمال تحت"],
      ["عربي + إنجليزي", "RTL حقيقي مش نسخة معكوسة"],
      ["لارافيل", "داشبوردات وAPIs وربط أنظمة"],
    ],
    finalNote: "بتفضّل الإيميل؟ استخدم الفورم القصيرة في صفحة التواصل، وواتساب متاح برضه.",
  },
};

const STYLE = `<style data-home-focus>[data-home-proof]{max-width:72rem;margin:0 auto;padding:0 1rem 2rem}[data-home-proof] ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem;list-style:none;margin:0;padding:0}@media(min-width:768px){[data-home-proof] ul{grid-template-columns:repeat(4,minmax(0,1fr))}}[data-home-proof] li{border:1px solid rgba(255,255,255,.08);background:rgba(17,24,39,.6);border-radius:.9rem;padding:1rem;text-align:center}[data-home-proof] strong{display:block;color:#fff;font-size:1.25rem;font-weight:800}[data-home-proof] span{display:block;color:#94A3B8;font-size:.875rem;margin-top:.25rem}[data-home-note]{color:#94A3B8;font-size:.9rem;margin-top:1rem;text-align:center}</style>`;

function removeSectionWithHeading(html, heading) {
  const h = html.indexOf(`>${heading}</h2>`);
  if (h < 0) return html;
  const start = html.lastIndexOf("<section", h);
  const end = html.indexOf("</section>", h) + "</section>".length;
  if (start < 0 || end < h) throw new Error(`cannot isolate section "${heading}"`);
  if (html.slice(start + 8, h).includes("<section")) throw new Error(`nested section before "${heading}"`);
  return html.slice(0, start) + html.slice(end);
}

for (const [locale, c] of Object.entries(pages)) {
  let html = fs.readFileSync(c.file, "utf8");
  const mainAt = html.indexOf('<main');
  if (mainAt < 0) throw new Error(`${c.file}: no <main>`);

  // 1. One clear headline.
  if (!html.includes(c.newH1)) {
    if (!html.includes(`>${c.oldH1}</h1>`)) throw new Error(`${c.file}: hero h1 not found`);
    html = html.replace(`>${c.oldH1}</h1>`, `>${c.newH1}</h1>`);
  }

  // 2. Drop the WhatsApp-only "what do you need built" section (it repeats "Problems I solve").
  html = removeSectionWithHeading(html, c.dupHeading);

  // 3. "Start a project" buttons land on the form itself.
  html = html.split(`href="${c.contact}"`).join(`href="${c.contact}#contact-form"`);

  // 4. Short factual proof strip right after the hero.
  html = html.replace(/<section data-home-proof[\s\S]*?<\/section>/, "");
  const heroEnd = html.indexOf("</section>", html.indexOf("<h1", mainAt)) + "</section>".length;
  const proof = `<section data-home-proof aria-label="${locale === "ar" ? "لمحة سريعة" : "At a glance"}"><ul>${c.proof.map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join("")}</ul></section>`;
  html = html.slice(0, heroEnd) + proof + html.slice(heroEnd);

  // 5. Email note under the closing call to action.
  html = html.replace(/<p data-home-note>[\s\S]*?<\/p>/, "");
  const closing = locale === "ar" ? "جاهز لبناء حل وردبريس أسرع وأكثر ذكاءً؟" : "Ready to build a faster, smarter WordPress solution?";
  const ch = html.indexOf(closing);
  if (ch < 0) throw new Error(`${c.file}: closing CTA not found`);
  const chEnd = html.indexOf("</section>", ch);
  const divEnd = html.lastIndexOf("</div>", chEnd);
  html = html.slice(0, divEnd) + `<p data-home-note>${c.finalNote}</p>` + html.slice(divEnd);

  // Scoped styles, once, at the start of <head>: the SEO generator re-appends its tags before </head>.
  html = html.replace(/<style data-home-focus>[\s\S]*?<\/style>/, "");
  html = html.replace(/<head\b[^>]*>/i, (tag) => `${tag}${STYLE}`);

  fs.writeFileSync(c.file, html);
}
console.log("Applied homepage focus to / and /ar/.");
