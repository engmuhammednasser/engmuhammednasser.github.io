import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import sharp from "sharp";

const root = resolve(".");
const source = process.env.EMBRYOLISSE_INPUT_DIR ? resolve(process.env.EMBRYOLISSE_INPUT_DIR) : null;
const slug = "embryolisse-shopify-optimization";
const data = JSON.parse(readFileSync(join(root, "data", "embryolisse-case-study.json"), "utf8"));
const manifest = [data.hero_asset, ...data.performance_evidence, ...data.sections.flatMap((section) => section.items.flatMap((item) => item.media))];
const media = new Map(manifest.map((item) => [item.filename, item]));
const ids = data.sections.flatMap((section) => section.items.map((item) => item.id));
if (new Set(ids).size !== 38 || data.sections.length !== 8 || media.size !== 71) throw new Error("Unexpected evidence inventory");
const referenced = new Set([data.hero_media, ...data.performance_evidence.map((item) => item.filename), ...data.sections.flatMap((section) => section.items.flatMap((item) => item.media.map((asset) => asset.filename)))]);
if (referenced.size !== 71 || [...referenced].some((name) => !media.has(name))) throw new Error("Evidence references do not match manifest");
const dest = join(root, "projects", slug);
mkdirSync(dest, { recursive: true });
for (const item of manifest) {
  const target = join(dest, item.filename);
  if (!existsSync(target)) {
    if (!source) throw new Error(`Missing public asset ${item.filename}; set EMBRYOLISSE_INPUT_DIR for initial import`);
    const origin = join(source, "media", "optimized-webp", item.filename);
    if (!existsSync(origin)) throw new Error(`Missing source asset ${item.filename}`);
    copyFileSync(origin, target);
  }
  const metadata = await sharp(target).metadata();
  if (metadata.width !== item.width || metadata.height !== item.height) throw new Error(`Wrong dimensions: ${item.filename}`);
}

const escape = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const route = (locale) => `/${locale === "ar" ? "ar/" : ""}work/${slug}/`;
const imageUrl = (file) => `/projects/${slug}/${file}`;
const terms = {
  en: { before: "Before", after: "After", current: "Documented state", problem: "Problem", change: "Change", value: "Intended benefit", results: "Dated results at a glance", chapters: "Explore the work", evidence: "Engineering and lab evidence", limits: "Delivery and limits", live: "Visit live store", contact: "Discuss a Shopify project", service: "Shopify development service", source: "Evidence", period: "September–15 November 2026", caveat: "These are dated laboratory and targeted request measurements, not current store-wide or real-user performance. No sales uplift was measured.", qa: "Changes were published through successive theme versions with rollback copies. Recorded checks included images, bundle navigation, video playback, cart addition, gift display and cart clearing. No real purchase was completed in the documented QA. The store was not rebuilt or migrated. Restock production status and end-to-end email delivery remain unverified.", more: "Read comparison and evidence", view: "View full screenshot" },
  ar: { before: "قبل", after: "بعد", current: "الحالة الموثقة", problem: "المشكلة", change: "التعديل", value: "الفائدة المستهدفة", results: "نتائج مؤرخة باختصار", chapters: "استعرض العمل", evidence: "الأدلة الهندسية والقياسات", limits: "التسليم وحدود التحقق", live: "زيارة المتجر", contact: "ناقش مشروع Shopify", service: "خدمة تطوير Shopify", source: "نوع الدليل", period: "سبتمبر–15 نوفمبر 2026", caveat: "هذه قياسات معملية مؤرخة لطلبات محددة، ولا تمثل أداء المتجر كله الآن أو أداء المستخدمين الفعلي. لم يُقَس أثر على المبيعات.", qa: "نُشرت التعديلات على نسخ متتابعة من القالب مع نسخ قابلة للرجوع. شملت الفحوص الصور والتنقل للباقات وتشغيل الفيديو والإضافة للسلة وظهور الهدية وتفريغ السلة. لم تُستكمل عملية شراء حقيقية. لم يُعَد بناء المتجر أو نقله إلى قالب آخر. نشر طلب الإشعار وإرسال البريد من البداية للنهاية غير متحقق منهما.", more: "اقرأ المقارنة والأدلة", view: "عرض الصورة كاملة" }
};
function figure(asset, locale) {
  const t = terms[locale];
  const side = asset.side === "before" ? t.before : asset.side === "after" ? t.after : asset.side?.startsWith("step-") ? `${locale === "ar" ? "الخطوة" : "Step"} ${asset.side.slice(-1)}` : t.current;
  const label = asset[`evidence_label_${locale}`] || "";
  const alt = asset[`alt_${locale}`] || asset.filename;
  return `<figure class="em-figure"><div class="em-figure-head"><strong>${escape(side)}</strong><span>${escape(label)}${asset.date ? ` · <time datetime="${escape(asset.date)}">${escape(asset.date)}</time>` : ""}</span></div><button type="button" data-case-study-screenshot data-full-src="${imageUrl(asset.filename)}" aria-label="${escape(t.view)}: ${escape(alt)}"><img src="${imageUrl(asset.filename)}" width="${asset.width}" height="${asset.height}" alt="${escape(alt)}" loading="lazy" decoding="async"></button><figcaption>${escape(alt)}</figcaption></figure>`;
}
function itemHtml(item, locale) {
  const t = terms[locale], c = item[locale];
  const assets = item.media.filter((asset) => asset.side !== "cover");
  const order = { before: 0, after: 1 };
  assets.sort((a, b) => (order[a.side] ?? 2) - (order[b.side] ?? 2));
  const visual = assets.length ? `<div class="em-comparison${assets.length === 1 ? " em-single" : ""}">${assets.map((asset) => figure(asset, locale)).join("")}</div>` : "";
  return `<article class="em-improvement" id="${item.id.toLowerCase()}"><div class="em-item-head"><span>${item.id}</span><h3>${escape(c.title)}</h3></div><dl><div><dt>${escape(t.problem)}</dt><dd>${escape(c.before)}</dd></div><div><dt>${escape(t.change)}</dt><dd>${escape(c.change)}</dd></div><div><dt>${escape(t.value)}</dt><dd>${escape(c.value)}</dd></div></dl>${visual}</article>`;
}
function page(locale) {
  const t = terms[locale], c = data.intro[locale], ar = locale === "ar";
  let template = readFileSync(join(root, ar ? "ar/about/index.html" : "about/index.html"), "utf8");
  const header = template.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  const footer = template.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  if (!header || !footer) throw new Error("Could not read current navigation/footer");
  const paired = route(ar ? "en" : "ar");
  const oppositeAbout = ar ? "/about/" : "/ar/about/";
  const nav = header.replaceAll(`href="${oppositeAbout}"`, `href="${paired}"`);
  const metrics = data.metrics.slice(0, 4).map((metric) => `<div class="em-metric"><strong>${escape(metric.value)}</strong><span>${escape(metric[locale])}<br><small>${locale === "ar" ? "لقطة الصفحة الرئيسية، 9 نوفمبر 2026؛ الصور وCSS طلبات مستهدفة" : "9 Nov 2026 homepage snapshot; image and CSS values cover targeted requests"}</small></span></div>`).join("");
  const chapters = data.sections.map((section) => `<a href="#${escape(section.id)}">${escape(section[locale])}</a>`).join("");
  const secondaryMetrics = data.metrics.slice(4).map((metric) => `<div class="em-metric"><strong>${escape(metric.value)}</strong><span>${escape(metric[locale])} · 9 Nov 2026</span></div>`).join("");
  const timeline = locale === "ar" ? "تباينت فحوص الصفحة الرئيسية للموبايل: 79 ثم 81 في 5 نوفمبر، و88 و95 و63 في 8 نوفمبر. وسجلت صفحة الباقة 62 و65، ونسخة الكمبيوتر الرئيسية 76 في 8 نوفمبر. هذه لقطات معملية منفصلة وليست تجربة مضبوطة أو نتيجة ثابتة." : "Mobile homepage lab scores varied: 79 then 81 on 5 November; 88, 95 and 63 on 8 November. The bundle product scored 62 and 65; the desktop homepage scored 76 on 8 November. These are separate lab snapshots, not a controlled experiment or stable result.";
  const sections = data.sections.map((section) => `<section class="em-chapter" id="${escape(section.id)}"><div class="em-chapter-title"><span>${String(data.sections.indexOf(section) + 1).padStart(2, "0")}</span><h2>${escape(section[locale])}</h2></div>${section.id === "engineering" ? `<div class="em-metrics">${secondaryMetrics}</div><p>${escape(timeline)}</p>` : ""}${section.items.map((item) => itemHtml(item, locale)).join("")}</section>`).join("");
  const performance = data.performance_evidence.map((asset) => figure(asset, locale)).join("");
  const title = `${c.title} | ${ar ? "محمد ناصر" : "Muhammed Nasser"}`;
  const description = c.summary;
  const canonical = `https://engmuhammednasser.github.io${route(locale)}`;
  const jsonLd = JSON.stringify({ "@context": "https://schema.org", "@type": "CreativeWork", name: c.title, description, url: canonical, inLanguage: locale, about: "Shopify storefront optimization" }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html><html lang="${locale}" dir="${ar ? "rtl" : "ltr"}" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/_next/static/chunks/3b8hwydtiy37e.css"><link rel="stylesheet" href="/scripts/portfolio-effects.css" data-portfolio-effects="style"><link rel="stylesheet" href="/scripts/embryolisse-case-study.css"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en" href="https://engmuhammednasser.github.io${route("en")}"><link rel="alternate" hreflang="ar" href="https://engmuhammednasser.github.io${route("ar")}"><link rel="alternate" hreflang="x-default" href="https://engmuhammednasser.github.io${route("en")}"><meta property="og:type" content="article"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:image" content="https://engmuhammednasser.github.io${imageUrl(data.hero_media)}"><meta property="og:url" content="${canonical}"><script type="application/ld+json">${jsonLd}</script><link rel="icon" href="/favicon.png"></head><body class="${ar ? "font-cairo" : "font-inter"} bg-[#05070D] text-[#F8FAFC] antialiased min-h-screen flex flex-col"><a href="#main-content" data-skip-link>${ar ? "تخطي إلى المحتوى الرئيسي" : "Skip to main content"}</a>${nav}<main id="main-content" class="em-page"><section class="em-hero"><div><p class="em-eyebrow">${escape(c.eyebrow)}</p><h1>${escape(c.title)}</h1><p class="em-lead">${escape(c.summary)}</p><p>${escape(c.role)} · ${escape(t.period)}</p><div class="em-actions"><a href="#storefront">${escape(c.cta_case)}</a><a href="${data.live_url}" target="_blank" rel="noopener noreferrer">${escape(t.live)}</a></div></div><figure><img src="${imageUrl(data.hero_media)}" width="${media.get(data.hero_media).width}" height="${media.get(data.hero_media).height}" alt="${escape(data.hero_caption[locale])}" fetchpriority="high"><figcaption>${escape(data.hero_caption[locale])}</figcaption></figure></section><section class="em-overview"><p>${escape(c.overview)}</p></section><section class="em-results"><h2>${escape(t.results)}</h2><div class="em-metrics">${metrics}</div><p>${escape(t.caveat)}</p></section><nav class="em-chapters" aria-label="${escape(t.chapters)}">${chapters}</nav>${sections}<section class="em-chapter" id="performance-evidence"><h2>${escape(t.evidence)}</h2><p>${escape(data.performance_note[locale])}</p><div class="em-comparison">${performance}</div></section><section class="em-chapter" id="delivery"><h2>${escape(t.limits)}</h2><p>${escape(t.qa)}</p><div class="em-actions"><a href="${data.live_url}" target="_blank" rel="noopener noreferrer">${escape(t.live)}</a><a href="${ar ? "/ar/services/" : "/services/"}#shopify-service">${escape(t.service)}</a><a href="${ar ? "/ar/contact/" : "/contact/"}">${escape(t.contact)}</a></div></section></main>${footer}<script src="/scripts/case-study-screenshots.js" defer></script><script src="/scripts/mobile-navigation.js" defer data-mobile-navigation="script"></script><script src="/scripts/portfolio-effects.js" defer data-portfolio-effects="script"></script></body></html>`;
}
for (const locale of ["en", "ar"]) {
  const target = join(root, locale === "ar" ? "ar" : "", "work", slug, "index.html");
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, page(locale));
}
const catalogPath = join(root, "data/projects.json");
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const cardCover = data.card_cover_media;
if (!/^[a-z0-9-]+\.webp$/.test(cardCover)) throw new Error("Invalid Work card cover filename");
const cardCoverPath = join(dest, cardCover);
if (!existsSync(cardCoverPath)) throw new Error(`Missing Work card cover: ${cardCover}`);
const cover = await sharp(cardCoverPath).metadata();
if (cover.width < 1200 || cover.height < 900 || Math.abs(cover.width / cover.height - 4 / 3) > 0.01) throw new Error("Work card cover must be a high-resolution 4:3 image");
const prior = catalog.projects.find((entry) => entry.slug === slug);
const variant = (name) => existsSync(join(dest, "optimized", name)) ? `/projects/${slug}/optimized/${name}` : null;
const project = { id: slug, slug, category: "ecommerce", featured: true, title: { en: data.intro.en.title, ar: data.intro.ar.title }, description: { en: data.intro.en.summary, ar: data.intro.ar.summary }, eyebrow: { en: data.intro.en.eyebrow, ar: data.intro.ar.eyebrow }, technologies: ["Shopify", "Liquid", "CSS", "JavaScript"], thumbnail: { original: imageUrl(cardCover), avif480: variant("thumb-480.avif"), avif800: variant("thumb-800.avif"), webp480: variant("thumb-480.webp"), webp800: variant("thumb-800.webp"), width: cover.width, height: cover.height, aspectRatio: cover.width / cover.height }, caseStudy: { en: route("en"), ar: route("ar") }, liveUrl: data.live_url, availability: "case-study+live", status: "published" };
catalog.projects = [project, ...catalog.projects.filter((entry) => entry.slug !== slug)];
writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + "\n");
console.log(`Generated ${ids.length} improvements and ${media.size} shared assets in paired case studies.`);
