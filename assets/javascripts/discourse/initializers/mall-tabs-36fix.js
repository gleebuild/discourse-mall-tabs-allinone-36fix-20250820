import { apiInitializer } from "discourse/lib/api";

export default apiInitializer("1.8.0", (api) => {
  const TABS = [
    { key: "mall", label: "商城", path: "/mall" },
    { key: "mall_admin", label: "管理", path: "/mall/admin", adminOnly: true }
  ];

  const navEl = () =>
    document.querySelector(".navigation-container .nav") ||
    document.querySelector(".nav-pills");

  const listArea = () =>
    document.querySelector("#list-area") || document.querySelector(".list-area");

  const inDiscovery = () => !!navEl() && !!listArea();

  function ensureTabs() {
    const nav = navEl(); if (!nav) return;
    const currentUser = api.getCurrentUser && api.getCurrentUser();

    TABS.forEach(t => {
      if (t.adminOnly && !(currentUser && currentUser.admin)) return;
      if (nav.querySelector(`.mall-tab[data-tab="${t.key}"]`)) return;

      const li = document.createElement("li");
      li.className = "nav-item mall-tab";
      li.dataset.tab = t.key;

      const a = document.createElement("a");
      a.href = `/latest?${t.key}=1`;
      a.textContent = t.label;
      a.addEventListener("click", (e) => {
        if (!inDiscovery()) return;
        e.preventDefault();
        activate(t.key, t.path);
        const u = new URL(window.location.href);
        TABS.forEach(x => u.searchParams.delete(x.key));
        u.searchParams.set(t.key, "1");
        history.pushState({ mall: { tab: t.key, path: t.path } }, "", u.toString());
      });

      li.appendChild(a);
      nav.appendChild(li);
    });
  }

  function underlineExclusive(key) {
    const nav = navEl(); if (!nav) return;
    nav.querySelectorAll(".nav-item.active, li.active").forEach(li => {
      li.classList.remove("active");
      const a = li.querySelector("a");
      if (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); }
    });
    const li = nav.querySelector(`.mall-tab[data-tab="${key}"]`);
    const a = li && li.querySelector("a");
    if (li && a) {
      li.classList.add("active");
      a.classList.add("active");
      a.setAttribute("aria-current", "page");
    }
  }

  function showEmbed(html, status, snippet) {
    const area = listArea(); if (!area) return;
    let wrap = area.querySelector("#mall-embed-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.id = "mall-embed-wrap"; wrap.className = "mall-embed-wrap"; area.appendChild(wrap); }
    Array.from(area.children).forEach(el => { el.style.display = el === wrap ? "" : "none"; });
    if (!html) html = "<div class='mall-embed-loading'>（无内容）</div>";
    wrap.innerHTML = (status && status !== 200)
      ? `<div class="mall-embed-status">HTTP ${status}</div>` + (snippet ? `<pre class="mall-embed-snippet">${snippet}</pre>` : "") + html
      : html;
    interceptInside(wrap);
  }

  async function fetchInner(url) {
    const res = await fetch(url, { credentials: "same-origin", redirect: "follow" });
    const txt = await res.text();
    let html = txt || "";
    let snippet = txt ? txt.slice(0, 400) : "";
    try {
      const doc = new DOMParser().parseFromString(txt, "text/html");
      const cont = doc.querySelector(".wrap .container") || doc.querySelector(".container");
      if (cont) html = cont.innerHTML;
    } catch(e) {
      // ignore parse errors
    }
    return { html, status: res.status, snippet };
  }

  async function loadInto(path, key) {
    const area = listArea(); if (!area) return;
    let wrap = area.querySelector("#mall-embed-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.id = "mall-embed-wrap"; wrap.className = "mall-embed-wrap"; area.appendChild(wrap); }
    wrap.innerHTML = "<div class='mall-embed-loading'>加载中…</div>";
    Array.from(area.children).forEach(el => { el.style.display = el === wrap ? "" : "none"; });

    try {
      const { html, status, snippet } = await fetchInner(path);
      showEmbed(html, status, snippet);
      underlineExclusive(key);
    } catch (e) {
      console.error("Mall embed error", e);
      showEmbed("<div class='mall-embed-loading'>加载失败</div>", 0);
    }
  }

  function interceptInside(root) {
    root.querySelectorAll("a[href^='/mall']").forEach(a => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const href = a.getAttribute("href");
        const key = href.startsWith("/mall/admin") ? "mall_admin" : "mall";
        loadInto(href, key);
        const u = new URL(window.location.href);
        TABS.forEach(x => u.searchParams.delete(x.key));
        u.searchParams.set(key, "1");
        history.pushState({ mall: { tab: key, path: href } }, "", u.toString());
      });
    });
  }

  function activate(key, path) { loadInto(path, key); }

  function syncFromURL() {
    if (!inDiscovery()) return;
    const u = new URL(window.location.href);
    let key = null;
    if (u.searchParams.get("mall") === "1") key = "mall";
    if (u.searchParams.get("mall_admin") === "1") key = "mall_admin";
    if (key) {
      const state = history.state && history.state.mall;
      const path = (state && state.path) || (key === "mall_admin" ? "/mall/admin" : "/mall");
      activate(key, path);
    } else {
      const area = listArea(); if (!area) return;
      Array.from(area.children).forEach(el => {
        if (el.id === "mall-embed-wrap") el.style.display = "none";
        else el.style.removeProperty("display");
      });
      const nav = navEl();
      nav && nav.querySelectorAll(".mall-tab").forEach(li => {
        li.classList.remove("active");
        const a = li.querySelector("a"); if (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); }
      });
    }
  }

  if (inDiscovery()) { ensureTabs(); syncFromURL(); }
  api.onPageChange(() => { if (inDiscovery()) { ensureTabs(); syncFromURL(); } });
  window.addEventListener("popstate", () => { if (inDiscovery()) syncFromURL(); });
});
