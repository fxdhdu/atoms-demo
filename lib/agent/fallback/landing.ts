import type { ProjectFiles } from "../../types";
import { configComment, escapeHtml } from "./common";
import type { FallbackConfig } from "./types";

export function renderLanding(config: FallbackConfig): ProjectFiles {
  const title = escapeHtml(config.title);
  const tagline = escapeHtml(config.tagline || "让好产品被更多人看见");
  const bodyClass = config.dark ? ' class="dark"' : "";

  const faqSection = config.faq
    ? `
    <section class="section faq" id="faq">
      <h2>常见问题</h2>
      <p class="section-sub">关于这个产品和页面，你可能想知道的事。</p>
      <div class="faq-list">
        <div class="faq-item open">
          <button class="faq-q" type="button" aria-expanded="true">这个页面可以用来做什么？<span class="faq-icon">+</span></button>
          <div class="faq-a"><p>用来展示产品的核心价值、建立信任，并引导访客采取下一步行动。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" type="button" aria-expanded="false">页面支持手机访问吗？<span class="faq-icon">+</span></button>
          <div class="faq-a"><p>支持。所有版块都是响应式布局，在手机与桌面上都能正常浏览和操作。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" type="button" aria-expanded="false">可以修改页面内容和配色吗？<span class="faq-icon">+</span></button>
          <div class="faq-a"><p>可以。回到项目对话里告诉我你的想法，例如「把主题改成绿色」，团队会生成新的版本。</p></div>
        </div>
      </div>
    </section>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  ${configComment(config)}
  <link rel="stylesheet" href="styles.css">
</head>
<body${bodyClass}>
  <header class="site-header">
    <nav class="nav container">
      <a class="brand" href="#top">
        <span class="brand-mark" aria-hidden="true">✦</span>
        <span>${title}</span>
      </a>
      <button class="nav-toggle" id="navToggle" type="button" aria-label="切换导航" aria-expanded="false">☰</button>
      <div class="nav-links" id="navLinks">
        <a href="#features">特性</a>
        ${config.faq ? '<a href="#faq">常见问题</a>' : ""}
        <a href="#cta">立即开始</a>
      </div>
    </nav>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container hero-inner">
        <span class="eyebrow">全新发布 · ${title}</span>
        <h1>${tagline}</h1>
        <p class="hero-sub">用清晰的表达与流畅的体验，把访客的注意力变成真实的行动。无需复杂配置，打开就能使用。</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#cta">立即体验</a>
          <a class="btn btn-ghost" href="#features">了解更多</a>
        </div>
        <div class="hero-stats">
          <div class="stat"><strong>99.9%</strong><span>稳定可用</span></div>
          <div class="stat"><strong>2.5×</strong><span>效率提升</span></div>
          <div class="stat"><strong>24/7</strong><span>持续支持</span></div>
        </div>
      </div>
    </section>

    <section class="section" id="features">
      <div class="container">
        <h2>核心特性</h2>
        <p class="section-sub">从第一眼到每一步，都为更好的体验而设计。</p>
        <div class="feature-grid">
          <article class="feature-card">
            <div class="feature-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>
            </div>
            <h3>清晰的价值表达</h3>
            <p>用结构化的版块讲清楚你是谁、解决什么问题、为什么值得选择。</p>
          </article>
          <article class="feature-card">
            <div class="feature-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>
            </div>
            <h3>精心打磨的视觉</h3>
            <p>协调的配色、舒展的留白与自然的过渡动效，呈现专业的产品质感。</p>
          </article>
          <article class="feature-card">
            <div class="feature-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>
            </div>
            <h3>为移动端而生</h3>
            <p>响应式布局在手机与桌面上同样好用，随时随地把信息传递给访客。</p>
          </article>
        </div>
      </div>
    </section>
${faqSection}

    <section class="section" id="cta">
      <div class="container">
        <div class="cta-panel">
          <h2>准备好开始了吗？</h2>
          <p>现在就把想法变成页面。回到对话里描述你的下一处修改，团队会继续为你迭代。</p>
          <a class="btn btn-light" href="#top">立即行动</a>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© <span id="year"></span> ${title}</span>
      <span class="footer-note">由 Atoms Demo 生成</span>
    </div>
  </footer>

  <script src="app.js"></script>
</body>
</html>
`;

  const css = `:root {
  --accent: ${config.accent};
  --accent-ink: #ffffff;
  --bg: #ffffff;
  --surface: #f8fafc;
  --card: #ffffff;
  --text: #0f172a;
  --muted: #526076;
  --border: #e2e8f0;
  --shadow: 0 18px 45px -22px rgba(15, 23, 42, 0.35);
  --radius: 16px;
}

body.dark {
  --bg: #0b1120;
  --surface: #111a2e;
  --card: #131d33;
  --text: #f1f5f9;
  --muted: #94a3b8;
  --border: #22304c;
  --shadow: 0 18px 45px -22px rgba(0, 0, 0, 0.7);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
.container { width: min(1080px, 100% - 48px); margin: 0 auto; }

.site-header {
  position: sticky; top: 0; z-index: 20;
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}
.nav { display: flex; align-items: center; justify-content: space-between; height: 64px; }
.brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 1.05rem; }
.brand-mark {
  width: 30px; height: 30px; border-radius: 9px;
  display: inline-grid; place-items: center;
  background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, #ffffff));
  color: var(--accent-ink); font-size: 15px;
}
.nav-links { display: flex; align-items: center; gap: 26px; font-size: 0.95rem; color: var(--muted); }
.nav-links a:hover { color: var(--accent); }
.nav-links a[href="#cta"] {
  color: var(--accent-ink); background: var(--accent);
  padding: 8px 16px; border-radius: 999px; font-weight: 600;
}
.nav-toggle {
  display: none; border: 1px solid var(--border); background: var(--card);
  color: var(--text); border-radius: 10px; width: 40px; height: 40px; font-size: 18px; cursor: pointer;
}

.hero {
  padding: 92px 0 72px;
  background:
    radial-gradient(60% 55% at 50% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 72%),
    var(--bg);
}
.hero-inner { text-align: center; display: flex; flex-direction: column; align-items: center; }
.eyebrow {
  display: inline-block; padding: 7px 14px; border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent); font-size: 0.85rem; font-weight: 600; letter-spacing: 0.02em;
}
.hero h1 {
  margin: 22px 0 14px; font-size: clamp(2.3rem, 5.2vw, 3.9rem);
  line-height: 1.12; letter-spacing: -0.02em; max-width: 780px;
}
.hero-sub { margin: 0; max-width: 560px; color: var(--muted); font-size: 1.08rem; }
.hero-actions { display: flex; gap: 12px; margin-top: 30px; flex-wrap: wrap; justify-content: center; }
.btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 12px 24px; border-radius: 999px; font-weight: 600; font-size: 0.98rem;
  transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}
.btn:hover { transform: translateY(-2px); }
.btn-primary { background: var(--accent); color: var(--accent-ink); box-shadow: 0 14px 28px -14px var(--accent); }
.btn-ghost { border: 1px solid var(--border); background: var(--card); color: var(--text); }
.btn-light { background: #ffffff; color: #0f172a; }

.hero-stats {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px; margin-top: 56px; width: min(680px, 100%);
}
.stat {
  background: var(--card); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 18px 12px; display: flex; flex-direction: column; gap: 2px;
}
.stat strong { font-size: 1.5rem; letter-spacing: -0.01em; }
.stat span { color: var(--muted); font-size: 0.86rem; }

.section { padding: 76px 0; }
.section h2 { font-size: clamp(1.6rem, 3.2vw, 2.2rem); margin: 0 0 8px; letter-spacing: -0.01em; }
.section-sub { color: var(--muted); margin: 0 0 34px; }
#features { background: var(--surface); }

.feature-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.feature-card {
  background: var(--card); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 26px 24px; box-shadow: var(--shadow);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.feature-card:hover { transform: translateY(-4px); }
.feature-icon {
  width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center;
  background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent); margin-bottom: 16px;
}
.feature-card h3 { margin: 0 0 8px; font-size: 1.08rem; }
.feature-card p { margin: 0; color: var(--muted); font-size: 0.95rem; }

.faq-list { display: grid; gap: 12px; max-width: 780px; }
.faq-item { border: 1px solid var(--border); border-radius: 14px; background: var(--card); overflow: hidden; }
.faq-q {
  width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 18px 20px; background: transparent; border: 0; color: var(--text);
  font: inherit; font-weight: 600; text-align: left; cursor: pointer;
}
.faq-icon { color: var(--accent); font-size: 1.2rem; transition: transform 0.2s ease; }
.faq-item.open .faq-icon { transform: rotate(45deg); }
.faq-a { display: none; padding: 0 20px 18px; color: var(--muted); }
.faq-item.open .faq-a { display: block; }

.cta-panel {
  border-radius: 24px; padding: 54px 32px; text-align: center;
  background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 62%, #000000));
  color: #ffffff; box-shadow: var(--shadow);
}
.cta-panel h2 { color: #ffffff; margin-bottom: 10px; }
.cta-panel p { margin: 0 auto 26px; max-width: 520px; color: color-mix(in srgb, #ffffff 86%, transparent); }

.site-footer { border-top: 1px solid var(--border); padding: 26px 0; color: var(--muted); font-size: 0.88rem; }
.footer-inner { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }

@media (max-width: 860px) {
  .feature-grid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .nav-toggle { display: inline-flex; align-items: center; justify-content: center; }
  .nav-links {
    display: none; position: absolute; top: 64px; right: 24px; left: 24px;
    flex-direction: column; align-items: stretch; gap: 4px;
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 10px; box-shadow: var(--shadow);
  }
  .nav-links.open { display: flex; }
  .nav-links a { padding: 10px 12px; border-radius: 9px; }
  .nav-links a[href="#cta"] { text-align: center; }
  .hero { padding: 64px 0 54px; }
  .hero-stats { grid-template-columns: 1fr; max-width: 320px; }
  .section { padding: 56px 0; }
}
`;

  const js = `(function () {
  var navToggle = document.getElementById("navToggle");
  var navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    navLinks.addEventListener("click", function (event) {
      if (event.target && event.target.tagName === "A") {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  var questions = document.querySelectorAll(".faq-q");
  questions.forEach(function (button) {
    button.addEventListener("click", function () {
      var item = button.closest(".faq-item");
      if (!item) return;
      var open = item.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
    });
  });

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
`;

  return { "index.html": html, "styles.css": css, "app.js": js };
}
