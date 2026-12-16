import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// Paired EN/AR contact form on /contact/. Posts to the owner's private inbox
// (job.maharon.org), which accepts this origin only, drops the honeypot,
// stores the message and notifies the owner. No third-party form service,
// no JavaScript: the result is shown with :target on #contact-sent / #contact-error.
const ENDPOINT = "https://job.maharon.org/inbound/contact";
const copy = {
  en: {
    heading: "Send a message",
    intro: "Prefer email over WhatsApp? Tell me about the project and I will reply by email.",
    name: "Your name", email: "Email", phone: "Phone or WhatsApp (optional)", company: "Company (optional)", budget: "Budget range (optional)",
    message: "What do you need built?", placeholder: "A short description of the project, the platform and the timeline.",
    send: "Send message",
    sent: "Thanks, your message has been sent. I will reply by email.",
    error: "The message could not be sent. Check the fields and try again, or use WhatsApp."
  },
  ar: {
    heading: "ابعت رسالة",
    intro: "لو بتفضّل الإيميل عن واتساب، اكتب لي تفاصيل المشروع وهرد عليك بالإيميل.",
    name: "الاسم", email: "البريد الإلكتروني", phone: "الموبايل أو واتساب (اختياري)", company: "الشركة (اختياري)", budget: "الميزانية التقريبية (اختياري)",
    message: "محتاج تبني إيه؟", placeholder: "وصف قصير للمشروع والمنصة والمدة المتوقعة.",
    send: "إرسال الرسالة",
    sent: "شكرًا، رسالتك وصلت. هرد عليك بالإيميل.",
    error: "الرسالة ما اتبعتتش. راجع البيانات وحاول تاني، أو تواصل على واتساب."
  }
};

const css = `#contact-form{max-width:48rem;margin:0 auto;padding:4rem 1rem}#contact-form .cf-card{border:1px solid rgba(56,189,248,.25);background:#111827;border-radius:1rem;padding:1.5rem}@media(min-width:768px){#contact-form .cf-card{padding:2.5rem}}#contact-form h2{font-size:1.75rem;font-weight:700;margin:0 0 .5rem}#contact-form .cf-intro{color:#CBD5E1;line-height:1.8;margin:0 0 1.5rem}#contact-form .cf-grid{display:grid;gap:1rem}@media(min-width:640px){#contact-form .cf-grid{grid-template-columns:1fr 1fr}#contact-form .cf-full{grid-column:1/-1}}#contact-form label{display:block;font-size:.875rem;font-weight:600;color:#E2E8F0;margin-bottom:.375rem}#contact-form input,#contact-form textarea{width:100%;box-sizing:border-box;border:1px solid rgba(148,163,184,.35);background:#0B1120;color:#F8FAFC;border-radius:.5rem;padding:.75rem;font:inherit}#contact-form textarea{min-height:9rem;resize:vertical}#contact-form input:focus-visible,#contact-form textarea:focus-visible,#contact-form button:focus-visible{outline:2px solid #7DD3FC;outline-offset:2px}#contact-form button{margin-top:1.25rem;min-height:2.75rem;border:0;border-radius:.5rem;background:#22C55E;color:#052E16;font-weight:700;padding:.75rem 1.5rem;cursor:pointer}#contact-form button:hover{background:#4ADE80}#contact-form .cf-hp{position:absolute;inset-inline-start:-9999px;width:1px;height:1px;overflow:hidden}#contact-form .cf-status{display:none;border-radius:.5rem;padding:.75rem 1rem;margin-bottom:1.25rem;font-weight:600}#contact-form .cf-status:target{display:block}#contact-sent{background:rgba(34,197,94,.12);color:#86EFAC;border:1px solid rgba(34,197,94,.4)}#contact-error{background:rgba(239,68,68,.12);color:#FCA5A5;border:1px solid rgba(239,68,68,.4)}`;

function section(locale) {
  const c = copy[locale];
  const field = (id, label, input, full = false) =>
    `<div${full ? ' class="cf-full"' : ""}><label for="cf-${id}">${label}</label>${input}</div>`;
  return `<section id="contact-form" data-contact-form aria-labelledby="cf-heading"><style>${css}</style><div class="cf-card">`
    + `<p id="contact-sent" class="cf-status" role="status">${c.sent}</p>`
    + `<p id="contact-error" class="cf-status" role="alert">${c.error}</p>`
    + `<h2 id="cf-heading">${c.heading}</h2><p class="cf-intro">${c.intro}</p>`
    + `<form action="${ENDPOINT}" method="POST" accept-charset="UTF-8">`
    + `<input type="hidden" name="lang" value="${locale}">`
    + `<div class="cf-grid">`
    + field("name", c.name, `<input id="cf-name" name="name" required maxlength="120" autocomplete="name">`)
    + field("email", c.email, `<input id="cf-email" type="email" name="email" required maxlength="190" autocomplete="email" dir="ltr">`)
    + field("phone", c.phone, `<input id="cf-phone" type="tel" name="phone" maxlength="40" autocomplete="tel" inputmode="tel" dir="ltr">`)
    + field("company", c.company, `<input id="cf-company" name="company" maxlength="150" autocomplete="organization">`)
    + field("budget", c.budget, `<input id="cf-budget" name="budget" maxlength="60">`)
    + field("message", c.message, `<textarea id="cf-message" name="message" required minlength="10" maxlength="5000" placeholder="${c.placeholder}"></textarea>`, true)
    + `</div>`
    + `<div class="cf-hp" aria-hidden="true"><label for="cf-website">Website</label><input id="cf-website" name="website" tabindex="-1" autocomplete="off"></div>`
    + `<button type="submit">${c.send}</button></form></div></section>`;
}

const block = /<section id="contact-form" data-contact-form[\s\S]*?<\/section>/;
for (const locale of ["en", "ar"]) {
  const file = resolve(".", locale === "ar" ? "ar" : "", "contact", "index.html");
  let html = readFileSync(file, "utf8").replace(block, "");
  const main = html.indexOf('<main class="flex-1" id="main-content">');
  if (main < 0) throw new Error(`Missing main in ${file}`);
  const heroEnd = html.indexOf("</section>", main);
  if (heroEnd < 0) throw new Error(`Missing hero section in ${file}`);
  const at = heroEnd + "</section>".length;
  html = html.slice(0, at) + section(locale) + html.slice(at);
  writeFileSync(file, html);
}
console.log("Applied paired contact form to /contact/ and /ar/contact/.");
