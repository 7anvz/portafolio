import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyApzmPnVWEdsIU-gKpU3aSyVIsemHYsKFE",
  authDomain: "blogdev-1db7d.firebaseapp.com",
  projectId: "blogdev-1db7d",
  storageBucket: "blogdev-1db7d.firebasestorage.app",
  messagingSenderId: "928580418256",
  appId: "1:928580418256:web:5d243dee0f2bc717d0bcd5",
  measurementId: "G-GPD5DKDX3R"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/* ============================================================
   STATE & DATA
   ============================================================ */
let POSTS = [];
let TAG_DATA = {};

const INITIAL_POSTS = [];
POSTS = [];

let ABOUT_DATA = {
  name: "Devorah Aquino",
  avatar: "https://i.ibb.co/PsTWS9F6/IMG-2093.jpg",
  occupation: "Estudiante de Psicología",
  company: "Universidad Privada del Norte",
  content: "<p>Tails Azimuth is a professor of atmospheric sciences at the Stanford AI Lab. His research interests includes complexity modelling of tailwinds, headwinds and crosswinds.</p>"
};

const SITE = {
  title: 'Portafolio',
  author: 'Devorah Aquino',
  siteRepo: 'https://github.com'
};

let currentPage = 'blog';
let currentTheme = 'system';
const POSTS_PER_PAGE = 5;
let blogPage = 1;
let currentTag = null;
let currentBlogView = 'compact';

/* ============================================================
   HELPERS
   ============================================================ */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatDateLong(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function slugify(text) {
  return text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
}

function updateTagData() {
  TAG_DATA = {};
  POSTS.forEach(p => {
    if (p.tags) {
      p.tags.forEach(t => {
        const normalized = t.trim().toUpperCase();
        TAG_DATA[normalized] = (TAG_DATA[normalized] || 0) + 1;
      });
    }
  });
}

function renderTagsHtml(tags) {
  if (!tags) return '';
  return tags.map(t =>
    `<a href="#" class="tag" onclick="window.navigate('tag-posts','${t}');return false;">${t.replace(/ /g, '-')}</a>`
  ).join('');
}

function renderPostItem(post) {
  if (currentBlogView === 'card') {
    const imgHtml = post.images && post.images.length > 0
      ? `<img src="${post.images[0]}" class="post-banner-thumb" alt="${post.title}">`
      : `<div class="post-banner-thumb empty-banner" style="background:var(--gray-200); display:flex; align-items:center; justify-content:center; color:var(--muted);"><svg style="width:2rem;height:2rem;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></div>`;
    return `
      <li class="post-item">
        <article>
          ${imgHtml}
          <div class="post-date"><time datetime="${post.date}">${formatDate(post.date)}</time></div>
          <div class="post-title" style="flex:1;">
            <a href="#" onclick="window.navigate('post','${post.slug}');return false;">${post.title}</a>
          </div>
          <div class="post-tags">${renderTagsHtml(post.tags)}</div>
          <div class="post-summary">${post.summary}</div>
          <div style="margin-top:auto;">
            <a href="#" class="read-more" onclick="window.navigate('post','${post.slug}');return false;">Leer post &rarr;</a>
          </div>
        </article>
      </li>
    `;
  } else {
    return `
      <li class="post-item">
        <article>
          <div class="post-grid">
            <dl>
              <dt class="sr-only">Published on</dt>
              <dd class="post-date"><time datetime="${post.date}">${formatDate(post.date)}</time></dd>
            </dl>
            <div class="post-content">
              <div>
                <div class="post-title">
                  <a href="#" onclick="window.navigate('post','${post.slug}');return false;">${post.title}</a>
                </div>
                <div class="post-tags">${renderTagsHtml(post.tags)}</div>
              </div>
              <div class="post-summary">${post.summary}</div>
              <div>
                <a href="#" class="read-more" onclick="window.navigate('post','${post.slug}');return false;">Leer post &rarr;</a>
              </div>
            </div>
          </div>
        </article>
      </li>
    `;
  }
}

/* ============================================================
   EXPORTS
   ============================================================ */
window.navigate = function (page, extra) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  currentPage = page;
  let el = document.getElementById(`page-${page}`);

  if (page === 'blog') {
    blogPage = 1;
    currentTag = null;
    document.title = `Blog | ${SITE.title}`;
    renderBlogPage();
  } else if (page === 'about') {
    document.title = `About | ${SITE.title}`;
    renderAboutPage();
  } else if (page === 'post') {
    renderPost(extra);
  } else if (page === 'tag-posts') {
    currentTag = extra;
    document.title = `${extra} | ${SITE.title}`;
    renderTagPosts(extra);
  } else if (page === 'admin') {
    document.title = `Admin | ${SITE.title}`;
  }

  if (el) el.classList.add('active');
  window.scrollTo(0, 0);
  window.closeThemeMenu();
};

window.setBlogView = function (view) {
  currentBlogView = view;
  const list = document.getElementById('blog-posts-list');
  list.className = view === 'compact' ? 'posts-list-compact' : 'posts-list-card';
  renderBlogPage();
};

/* THEME */
window.closeThemeMenu = function () {
  document.getElementById('theme-dropdown').classList.remove('open');
};
window.toggleThemeMenu = function () {
  document.getElementById('theme-dropdown').classList.toggle('open');
};
window.setTheme = function (theme) {
  currentTheme = theme;
  localStorage.setItem('theme', theme);
  const root = document.documentElement;
  if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    root.classList.add('dark');
    document.getElementById('theme-icon-sun').style.display = 'none';
    document.getElementById('theme-icon-moon').style.display = '';
  } else {
    root.classList.remove('dark');
    document.getElementById('theme-icon-sun').style.display = '';
    document.getElementById('theme-icon-moon').style.display = 'none';
  }
  window.closeThemeMenu();
};

/* MOBILE NAV */
window.openMobileNav = function () {
  document.getElementById('mobile-drawer').classList.add('open');
  document.getElementById('mobile-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
};
window.closeMobileNav = function () {
  document.getElementById('mobile-drawer').classList.remove('open');
  document.getElementById('mobile-overlay').classList.remove('open');
  document.body.style.overflow = '';
};

/* SEARCH */
window.openSearch = function () {
  document.getElementById('search-overlay').classList.add('open');
  document.getElementById('search-input').value = '';
  document.getElementById('search-results').innerHTML = '';
  document.getElementById('search-input').focus();
};
window.closeSearch = function () {
  document.getElementById('search-overlay').classList.remove('open');
};
window.closeSearchOnOverlay = function (e) {
  if (e.target === document.getElementById('search-overlay')) window.closeSearch();
};
window.performSearch = function () {
  const q = document.getElementById('search-input').value.trim().toLowerCase();
  const results = document.getElementById('search-results');
  if (!q) { results.innerHTML = ''; return; }

  const found = POSTS.filter(p =>
    p.title.toLowerCase().includes(q) ||
    p.summary.toLowerCase().includes(q) ||
    (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
  );

  if (!found.length) {
    results.innerHTML = `<div class="search-empty">No results for "<strong>${q}</strong>"</div>`;
    return;
  }
  results.innerHTML = found.map(p => `
    <div class="search-result-item" onclick="window.navigate('post','${p.slug}');window.closeSearch();">
      <h4>${p.title}</h4>
      <p>${p.summary.substring(0, 100)}…</p>
    </div>
  `).join('');
};

window.scrollToTop = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };

window.changeBlogPage = function (delta) {
  const allPosts = currentTag ? POSTS.filter(p => p.tags && p.tags.includes(currentTag)) : POSTS;
  const total = Math.ceil(allPosts.length / POSTS_PER_PAGE);
  blogPage = Math.max(1, Math.min(total, blogPage + delta));
  renderBlogPage();
  window.scrollTo(0, 0);
};

window.showAllBlogPosts = function () {
  currentTag = null;
  blogPage = 1;
  renderBlogPage();
};

/* ============================================================
   RENDER PAGES
   ============================================================ */
function renderBlogPage() {
  const allPosts = currentTag
    ? POSTS.filter(p => p.tags && p.tags.includes(currentTag))
    : POSTS;

  const totalPages = Math.ceil(allPosts.length / POSTS_PER_PAGE);
  const start = (blogPage - 1) * POSTS_PER_PAGE;
  const pagePosts = allPosts.slice(start, start + POSTS_PER_PAGE);

  const list = document.getElementById('blog-posts-list');
  list.innerHTML = pagePosts.length
    ? pagePosts.map(renderPostItem).join('')
    : '<li style="padding:3rem 0;color:var(--muted)">No posts found.</li>';

  document.getElementById('blog-page-title').textContent = currentTag ? `Tag: ${currentTag}` : 'Blog';

  // Pagination
  const prevBtn = document.getElementById('blog-prev-btn');
  const nextBtn = document.getElementById('blog-next-btn');
  const info = document.getElementById('blog-page-info');
  prevBtn.disabled = blogPage <= 1;
  nextBtn.disabled = blogPage >= totalPages;
  info.textContent = totalPages > 1 ? `${blogPage} of ${totalPages}` : '';
  document.getElementById('blog-pagination').style.display = totalPages > 1 ? '' : 'none';

  renderSidebarTags('blog-sidebar-tags', 'blog-all-posts-link', currentTag);
}

function renderSidebarTags(listId, allLinkId, activeTag) {
  const sorted = Object.entries(TAG_DATA).sort((a, b) => b[1] - a[1]);
  const ul = document.getElementById(listId);
  const allLink = document.getElementById(allLinkId);
  if (allLink) allLink.className = 'sidebar-all-posts' + (activeTag ? '' : ' active');

  ul.innerHTML = sorted.map(([t, count]) => `
    <li class="sidebar-tag-item">
      ${t === activeTag
      ? `<h3 class="sidebar-tag-link active">${t} (${count})</h3>`
      : `<a href="#" class="sidebar-tag-link" onclick="window.navigate('tag-posts','${t}');return false;">${t} (${count})</a>`
    }
    </li>
  `).join('');
}

function renderTagPosts(tag) {
  const normalizedTag = tag.trim().toUpperCase();
  const tagPosts = POSTS.filter(p => p.tags && p.tags.some(t => t.trim().toUpperCase() === normalizedTag));
  document.getElementById('tagposts-title').textContent = tag;

  const list = document.getElementById('tagposts-list');
  const oldView = currentBlogView;

  if (tagPosts.length === 1) {
    list.className = 'posts-list-compact';
    currentBlogView = 'compact';
  } else {
    list.className = 'posts-list-card';
    currentBlogView = 'card';
  }

  list.innerHTML = tagPosts.length
    ? tagPosts.map(renderPostItem).join('')
    : '<li style="padding:3rem 0;color:var(--muted)">No posts found.</li>';

  currentBlogView = oldView;
  renderSidebarTags('tagposts-sidebar-tags', 'tagposts-all-link', tag);
}

function renderPost(slug) {
  const post = POSTS.find(p => p.slug === slug);
  const container = document.getElementById('post-content');
  if (!post) {
    container.innerHTML = '<p>Post not found.</p>';
    return;
  }

  document.title = `${post.title} | ${SITE.title}`;
  const idx = POSTS.indexOf(post);
  const prev = POSTS[idx + 1] || null;
  const next = POSTS[idx - 1] || null;

  const authorHtml = `
    <dl class="post-author-col" style="padding: 0; margin: 0;">
      <dt class="sr-only">Authors</dt>
      <dd>
        <ul class="authors-list" style="list-style:none; padding:0; margin:0;">
          <li class="author-item" style="display:flex; align-items:center; gap:0.75rem; margin-bottom:1rem;">
            <img src="${ABOUT_DATA.avatar}" alt="author" style="width:2.5rem;height:2.5rem;border-radius:50%;object-fit:cover;" />
            <dl style="font-size:0.9375rem;font-weight:500; margin:0;">
              <dt class="sr-only">Name</dt>
              <dd style="color:var(--text); font-weight:700; line-height:1.2;">${ABOUT_DATA.name}</dd>
              <dd style="color:var(--muted); font-size:0.8125rem; line-height:1.2;">${ABOUT_DATA.occupation}</dd>
            </dl>
          </li>
        </ul>
      </dd>
    </dl>
  `;

  const bannerImg = post.images && post.images.length > 0 ? `<img src="${post.images[0]}" alt="${post.title}" class="post-banner-img" style="width:100%; max-height:400px; object-fit:cover; border-radius:0.5rem; margin-bottom:2rem;">` : '';
  const tagsHtml = post.tags ? renderTagsHtml(post.tags) : '';

  const html = `
    <article>
      <header style="padding-bottom:1.5rem; margin-bottom:1rem;">
        <p class="post-article-date"><time datetime="${post.date}">${formatDateLong(post.date)}</time></p>
        <h1 class="page-title">${post.title}</h1>
      </header>
      <div class="post-layout">
        <aside class="post-sidebar">
          ${authorHtml}
          <div class="post-sidebar-footer">
            ${post.tags && post.tags.length ? `
              <div style="margin-top:2rem; margin-bottom:2rem;">
                <h2 style="font-size:0.75rem; text-transform:uppercase; color:var(--muted); letter-spacing:0.05em; margin-bottom:0.75rem;">Tags</h2>
                <div class="post-tags">${tagsHtml}</div>
              </div>` : ''}
            <div style="display:flex; flex-direction:column; gap:1.5rem; font-size:0.875rem; border-top:1px solid var(--border); padding-top:1.5rem;">
              ${prev ? `<div><h2 style="font-size:0.75rem; text-transform:uppercase; color:var(--muted); margin-bottom:0.25rem;">Previous Article</h2><a href="#" onclick="window.navigate('post','${prev.slug}');return false;" style="color:var(--primary-500); font-weight:500;">${prev.title}</a></div>` : ''}
              ${next ? `<div><h2 style="font-size:0.75rem; text-transform:uppercase; color:var(--muted); margin-bottom:0.25rem;">Next Article</h2><a href="#" onclick="window.navigate('post','${next.slug}');return false;" style="color:var(--primary-500); font-weight:500;">${next.title}</a></div>` : ''}
            </div>
            <div style="margin-top:2rem; padding-top:1rem; border-top:1px solid var(--border);">
              <a href="#" onclick="window.navigate('blog');return false;" style="color:var(--primary-500); font-weight:500;">&larr; Back to the blog</a>
            </div>
          </div>
        </aside>
        <div class="post-body-col">
          ${bannerImg}
          <div class="prose max-w-none">
            ${typeof showdown !== 'undefined' ? mdConverter.makeHtml(post.content) : post.content}
          </div>
        </div>
      </div>
    </article>
  `;

  container.innerHTML = html;
  if (window.Prism) window.Prism.highlightAll();
}

function renderAboutPage() {
  const sidebar = document.getElementById('about-sidebar-content');
  sidebar.innerHTML = `
    <img src="${ABOUT_DATA.avatar}" alt="avatar" class="about-avatar" />
    <h3 class="about-name">${ABOUT_DATA.name}</h3>
    <div class="about-occupation">${ABOUT_DATA.occupation}</div>
    <div class="about-company">${ABOUT_DATA.company}</div>
  `;
  document.getElementById('about-main-content').innerHTML = `
    <div class="prose max-w-none">
      ${typeof showdown !== 'undefined' ? mdConverter.makeHtml(ABOUT_DATA.content) : ABOUT_DATA.content}
    </div>
  `;
}

/* ============================================================
   ADMIN
   ============================================================ */
window.adminLogin = function () {
  const pass = document.getElementById('admin-password').value;
  if (pass === '75239286') {
    document.getElementById('admin-login').style.display = 'none';
    document.getElementById('admin-dashboard').style.display = 'block';
    renderAdminPosts();
    renderAdminAbout();
  } else {
    alert('Contraseña incorrecta');
  }
};

/* CONFIG MARKDOWN (Showdown) */
const mdConverter = new showdown.Converter({
  tables: true,
  strikethrough: true,
  ghCodeBlocks: true,
  tasklists: true,
  simpleLineBreaks: true,
  openLinksInNewWindow: true
});

window.updatePreview = function() {
  const content = document.getElementById('edit-content').value;
  const preview = document.getElementById('admin-editor-preview');
  if (preview && typeof showdown !== 'undefined') {
    preview.innerHTML = mdConverter.makeHtml(content);
  }
};

window.updateAboutPreview = function() {
  const content = document.getElementById('edit-about-content').value;
  const preview = document.getElementById('about-preview');
  if (preview && typeof showdown !== 'undefined') {
    preview.innerHTML = mdConverter.makeHtml(content);
  }
};

window.showAdminTab = function (tab) {
  document.getElementById('admin-tab-posts').style.display = tab === 'posts' ? 'block' : 'none';
  document.getElementById('admin-tab-about').style.display = tab === 'about' ? 'block' : 'none';
  
  document.getElementById('btn-tab-posts').classList.toggle('active', tab === 'posts');
  document.getElementById('btn-tab-about').classList.toggle('active', tab === 'about');
};

/* EDITOR HISTORY */
let editorHistory = [];
let historyIndex = -1;
let historyTimeout = null;

window.saveHistory = function(immediate = false) {
  clearTimeout(historyTimeout);
  
  const save = () => {
    const textarea = document.getElementById('edit-content');
    if (!textarea) return;
    const content = textarea.value;
    
    // Si estamos en medio de la pila, cortamos el futuro
    if (historyIndex < editorHistory.length - 1) {
      editorHistory = editorHistory.slice(0, historyIndex + 1);
    }
    
    // Solo guardamos si es diferente al último estado
    if (editorHistory[historyIndex] !== content) {
      editorHistory.push(content);
      historyIndex++;
      // Limitamos el historial a 50 estados para no saturar
      if (editorHistory.length > 50) {
        editorHistory.shift();
        historyIndex--;
      }
    }
  };

  if (immediate) save();
  else historyTimeout = setTimeout(save, 800); // 800ms de debounce para escritura
};

window.editorAction = function(type, targetId = 'edit-content') {
  const textarea = document.getElementById(targetId);
  
  if (type === 'undo' && targetId === 'edit-content') {
    if (historyIndex > 0) {
      historyIndex--;
      textarea.value = editorHistory[historyIndex];
    }
    return;
  }
  if (type === 'redo' && targetId === 'edit-content') {
    if (historyIndex < editorHistory.length - 1) {
      historyIndex++;
      textarea.value = editorHistory[historyIndex];
    }
    return;
  }

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = textarea.value.substring(start, end);
  let replacement = '';

  switch(type) {
    case 'bold': replacement = `**${selectedText || 'texto'}**`; break;
    case 'italic': replacement = `*${selectedText || 'texto'}*`; break;
    case 'underline': replacement = `<u>${selectedText || 'texto'}</u>`; break; // Markdown no tiene subrayado nativo común
    case 'h2': replacement = `\n## ${selectedText || 'Título'}\n`; break;
    case 'h3': replacement = `\n### ${selectedText || 'Subtítulo'}\n`; break;
    case 'quote': replacement = `\n> ${selectedText || 'Cita importante'}\n`; break;
    case 'code': replacement = `\n\`\`\`javascript\n${selectedText || '// Escribe tu código aquí'}\n\`\`\`\n`; break;
    case 'ul': replacement = `\n- ${selectedText || 'Elemento 1'}\n- Elemento 2`; break;
    case 'ol': replacement = `\n1. ${selectedText || 'Paso 1'}\n2. Paso 2`; break;
    case 'table': 
      replacement = `\n| Encabezado 1 | Encabezado 2 |\n| ----------- | ----------- |\n| Dato A | Dato B |\n`; 
      break;
    case 'toc':
      replacement = `\n### Índice de contenidos\n- [Introducción](#introduccion)\n- [Desarrollo](#desarrollo)\n\n<h2 id="introduccion">Introducción</h2>\nTexto aquí...\n\n<h2 id="desarrollo">Desarrollo</h2>\nMás texto...`;
      break;
    case 'details':
      replacement = `\n<details>\n<summary>${selectedText || 'Haz clic para expandir'}</summary>\nContenido oculto...\n</details>\n`;
      break;
    case 'br':
      replacement = `  \n`; // Dos espacios y un enter es el estándar markdown para <br>
      break;
    case 'link': 
      const url = prompt('Ingresa la URL:', 'https://');
      if(url) replacement = `[${selectedText || 'Enlace'}](${url})`;
      else return;
      break;
    case 'video':
      const embed = prompt('Pega el código EMBED del video:');
      if(embed) replacement = `\n<div class="video-container">\n${embed}\n</div>\n`;
      else return;
      break;
    case 'pdf':
      const pdfUrl = prompt('Ingresa la URL del PDF:');
      if(pdfUrl) replacement = `\n[📄 Ver PDF: ${selectedText || 'Descargar Documento'}](${pdfUrl})\n`;
      else return;
      break;
    case 'image':
      const imgUrl = prompt('Ingresa la URL de la imagen:');
      if(imgUrl) replacement = `![descripción](${imgUrl})`;
      else return;
      break;
    case 'highlight':
      const color = document.getElementById('editor-highlight-color').value;
      replacement = `<mark style="background-color: ${color}; color: #000; padding: 0 0.2rem; border-radius: 0.2rem;">${selectedText || 'texto resaltado'}</mark>`;
      break;
  }

  textarea.value = textarea.value.substring(0, start) + replacement + textarea.value.substring(end);
  if (targetId === 'edit-content') window.saveHistory(true);
  
  if (targetId === 'edit-content') window.updatePreview();
  else if (targetId === 'edit-about-content') window.updateAboutPreview();
  
  textarea.focus();
  textarea.setSelectionRange(start + replacement.length, start + replacement.length);
};

function renderAdminPosts() {
  const list = document.getElementById('admin-posts-list');
  list.innerHTML = POSTS.map(p => `
    <div class="admin-post-card">
      <div class="admin-post-info">
        <h4>${p.title}</h4>
        <span>Slug: ${p.slug} • Fecha: ${p.date}</span>
      </div>
      <div class="admin-actions">
        <button class="btn-primary" onclick="window.editPost('${p.slug}')" style="background: var(--primary-500); padding: 0.5rem 1rem; font-size: 0.8rem;">Editar</button>
        <button class="btn-primary" onclick="window.deletePost('${p.slug}')" style="background: #ef4444; padding: 0.5rem 1rem; font-size: 0.8rem;">Borrar</button>
      </div>
    </div>
  `).join('');
}
/* SMART INPUT (Obsidian/Github Style) */
window.handleEditorKey = function(e) {
  const textarea = e.target;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const value = textarea.value;

  // Atajos de Teclado (Ctrl+B, Ctrl+I)
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase() === 'b') { e.preventDefault(); window.editorAction('bold'); return; }
    if (e.key.toLowerCase() === 'i') { e.preventDefault(); window.editorAction('italic'); return; }
    if (e.key.toLowerCase() === 'z') { e.preventDefault(); window.editorAction('undo'); return; }
    if (e.key.toLowerCase() === 'y') { e.preventDefault(); window.editorAction('redo'); return; }
  }

  // Auto-continuar listas al pulsar Enter
  if (e.key === 'Enter') {
    const lastLine = value.substring(0, start).split('\n').pop();
    const listMatch = lastLine.match(/^(\s*([-*+]|\d+\.)\s+)/);
    
    if (listMatch) {
      e.preventDefault();
      const prefix = listMatch[0];
      if (lastLine.trim() === listMatch[2] || lastLine.trim() === listMatch[2] + '.') {
         const newPos = start - lastLine.length;
         textarea.value = value.substring(0, newPos) + '\n' + value.substring(start);
         textarea.setSelectionRange(newPos + 1, newPos + 1);
      } else {
        const insert = '\n' + prefix;
        textarea.value = value.substring(0, start) + insert + value.substring(end);
        textarea.setSelectionRange(start + insert.length, start + insert.length);
      }
      window.saveHistory(true);
      window.updatePreview();
    }
  }

  // Auto-pareo de símbolos (Mejorado)
  const pairs = { '(': ')', '[': ']', '`': '`', '"': '"', "'": "'" };
  if (pairs[e.key]) {
    e.preventDefault();
    const close = pairs[e.key];
    const selection = value.substring(start, end);
    const insert = e.key + selection + close;
    textarea.value = value.substring(0, start) + insert + value.substring(end);
    if (start === end) textarea.setSelectionRange(start + 1, start + 1);
    else textarea.setSelectionRange(start, start + insert.length);
    window.saveHistory();
    window.updatePreview();
  }
};

window.editPost = function (slug) {
  const editor = document.getElementById('admin-post-editor');
  editor.style.display = 'block';
  editor.style.opacity = '0';
  editor.style.transform = 'translateY(20px)';
  
  // Simple entry animation
  setTimeout(() => {
    editor.style.transition = 'all 0.4s ease';
    editor.style.opacity = '1';
    editor.style.transform = 'translateY(0)';
  }, 10);

  const textarea = document.getElementById('edit-content');
  // Reset History
  editorHistory = [textarea.value];
  historyIndex = 0;
  window.updatePreview();

  if (slug === 'new') {
    document.getElementById('admin-editor-title').textContent = 'Crear Nuevo Blog';
    document.getElementById('edit-original-slug').value = '';
    document.getElementById('edit-slug').value = '';
    document.getElementById('edit-title').value = '';
    document.getElementById('edit-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('edit-tags').value = '';
    document.getElementById('edit-image').value = '';
    document.getElementById('edit-summary').value = '';
    document.getElementById('edit-content').value = '';
  } else {
    const post = POSTS.find(p => p.slug === slug);
    if (!post) return;
    document.getElementById('admin-editor-title').textContent = 'Editar Blog';
    document.getElementById('edit-original-slug').value = post.slug;
    document.getElementById('edit-slug').value = post.slug;
    document.getElementById('edit-title').value = post.title;
    document.getElementById('edit-date').value = post.date;
    document.getElementById('edit-tags').value = post.tags ? post.tags.join(', ') : '';
    document.getElementById('edit-image').value = post.images && post.images.length ? post.images[0] : '';
    document.getElementById('edit-summary').value = post.summary || '';
    document.getElementById('edit-content').value = post.content || '';
  }
};

window.cancelEdit = function () {
  document.getElementById('admin-post-editor').style.display = 'none';
};

window.savePost = async function () {
  const originalSlug = document.getElementById('edit-original-slug').value;
  const newSlug = slugify(document.getElementById('edit-slug').value);
  if (!newSlug) { alert('El slug es requerido'); return; }

  const postData = {
    slug: newSlug,
    title: document.getElementById('edit-title').value,
    date: document.getElementById('edit-date').value,
    tags: document.getElementById('edit-tags').value.split(',').map(t => t.trim().toUpperCase()).filter(Boolean),
    images: document.getElementById('edit-image').value ? [document.getElementById('edit-image').value] : [],
    summary: document.getElementById('edit-summary').value,
    content: document.getElementById('edit-content').value
  };

  try {
    if (originalSlug && originalSlug !== newSlug) {
      await deleteDoc(doc(db, "posts", originalSlug));
    }
    await setDoc(doc(db, "posts", newSlug), postData);
    alert('Blog guardado exitosamente en la nube');
  } catch (error) {
    console.error("Error saving post:", error);
    alert('Error de permisos en Firebase. Se ha guardado localmente en esta sesión (para la nube, asegúrate de que tus reglas de Firestore permitan escritura).');
  }

  // Update local state unconditionally
  if (originalSlug) {
    POSTS = POSTS.filter(p => p.slug !== originalSlug);
  }
  const idx = POSTS.findIndex(p => p.slug === newSlug);
  if (idx > -1) POSTS[idx] = postData;
  else POSTS.push(postData);

  POSTS.sort((a, b) => new Date(b.date) - new Date(a.date));
  updateTagData();
  renderAdminPosts();
  window.cancelEdit();
};

window.deletePost = async function (slug) {
  if (confirm('¿Estás seguro de eliminar este blog?')) {
    try {
      await deleteDoc(doc(db, "posts", slug));
      alert('Blog eliminado de la nube');
    } catch (e) {
      console.error(e);
      alert('Error de permisos en Firebase, se eliminará localmente por ahora.');
    }
    POSTS = POSTS.filter(p => p.slug !== slug);
    updateTagData();
    renderAdminPosts();
  }
};

function renderAdminAbout() {
  document.getElementById('edit-about-name').value = ABOUT_DATA.name;
  document.getElementById('edit-about-avatar').value = ABOUT_DATA.avatar;
  document.getElementById('edit-about-occ').value = ABOUT_DATA.occupation;
  document.getElementById('edit-about-comp').value = ABOUT_DATA.company;
  document.getElementById('edit-about-content').value = ABOUT_DATA.content;
  window.updateAboutPreview();
}

window.saveAbout = async function () {
  const data = {
    name: document.getElementById('edit-about-name').value,
    avatar: document.getElementById('edit-about-avatar').value,
    occupation: document.getElementById('edit-about-occ').value,
    company: document.getElementById('edit-about-comp').value,
    content: document.getElementById('edit-about-content').value
  };

  try {
    await setDoc(doc(db, "settings", "about"), data);
    ABOUT_DATA = data;
    alert('About guardado exitosamente');
  } catch (e) {
    alert('Error guardando About: ' + e.message);
  }
};

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('footer-year').textContent = new Date().getFullYear();
  const saved = localStorage.getItem('theme') || 'system';
  window.setTheme(saved);

  // Load from Firebase
  try {
    const querySnapshot = await getDocs(collection(db, "posts"));
    const fbPosts = [];
    querySnapshot.forEach((doc) => {
      fbPosts.push(doc.data());
    });

    if (fbPosts.length > 0) {
      const merged = [...POSTS];
      fbPosts.forEach(fbp => {
        const idx = merged.findIndex(p => p.slug === fbp.slug);
        if (idx > -1) merged[idx] = fbp;
        else merged.push(fbp);
      });
      POSTS = merged;
    }

    POSTS.sort((a, b) => new Date(b.date) - new Date(a.date));

    const aboutDoc = await getDoc(doc(db, "settings", "about"));
    if (aboutDoc.exists()) {
      ABOUT_DATA = aboutDoc.data();
    }
  } catch (error) {
    console.error("Firebase error", error);
    // If empty or error, we still continue with empty POSTS
  }

  updateTagData();
  window.navigate('blog');
});
