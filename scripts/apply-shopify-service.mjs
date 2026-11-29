import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(".");
const copy = {
  en: {
    title: "Shopify Development & Store Optimization",
    description: "Theme customization, storefront UX, localized shopping experiences, product and collection improvements, promotional and cart behavior, performance optimization and ongoing technical maintenance.",
    caseStudy: "Explore the Embryolisse case study",
    contact: "Discuss your Shopify store"
  },
  ar: {
    title: "تطوير وتحسين متاجر Shopify",
    description: "تخصيص القوالب وتحسين تجربة التسوق والتعريب وعرض المنتجات والتصنيفات وتجربة العروض والسلة، وتحسين الأداء والصيانة التقنية المستمرة.",
    caseStudy: "استعرض دراسة حالة إمبريوليس",
    contact: "ناقش تطوير متجرك على Shopify"
  }
};
function service(locale) {
  const c = copy[locale], prefix = locale === "ar" ? "/ar" : "";
  return `<section id="shopify-service" data-shopify-service class="mx-auto max-w-6xl px-4 py-12"><div class="rounded-2xl border border-[#38BDF8]/25 bg-[#111827] p-6 md:p-10"><p class="mb-3 text-sm font-bold tracking-wide text-[#38BDF8]">Shopify · Liquid</p><h2 class="mb-4 text-2xl font-bold md:text-3xl">${c.title}</h2><p class="max-w-3xl leading-8 text-[#CBD5E1]">${c.description}</p><div class="mt-6 flex flex-wrap gap-3"><a class="inline-flex min-h-11 items-center rounded-lg border border-[#38BDF8]/40 px-5 py-3 font-semibold text-[#7DD3FC] hover:bg-[#38BDF8]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC]" href="${prefix}/work/embryolisse-shopify-optimization/">${c.caseStudy}</a><a class="inline-flex min-h-11 items-center rounded-lg border border-[#22C55E]/40 px-5 py-3 font-semibold text-[#86EFAC] hover:bg-[#22C55E]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86EFAC]" href="${prefix}/contact/">${c.contact}</a></div></div></section>`;
}
for (const locale of ["en", "ar"]) for (const route of ["", "services/", "about/", "contact/"]) {
  const file = resolve(root, locale === "ar" ? "ar" : "", route, "index.html");
  let html = readFileSync(file, "utf8");
  html = html.replace(/<section id="shopify-service" data-shopify-service[\s\S]*?<\/section>/, "");
  if (!html.includes("</main>")) throw new Error(`Missing main in ${file}`);
  html = html.replace("</main>", `${service(locale)}</main>`);
  writeFileSync(file, html);
}
console.log("Applied paired Shopify service sections across Home, Services, About and Contact.");
