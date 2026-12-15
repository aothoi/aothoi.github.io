// Parses public/content.md into a plain object the site renders.
// Format is documented at the top of content.md.

const META_KEY = /^([a-z_]+):\s?(.*)$/;

function splitPair(value) {
  const i = value.indexOf('|');
  if (i === -1) return { label: value.trim(), url: '' };
  return { label: value.slice(0, i).trim(), url: value.slice(i + 1).trim() };
}

function parseFrontMatter(text) {
  const settings = {};
  let currentList = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && currentList) {
      settings[currentList].push(splitPair(item[1]));
      continue;
    }
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) {
      const [, key, value] = m;
      if (value === '') {
        settings[key] = [];
        currentList = key;
      } else {
        settings[key] = value.trim();
        currentList = null;
      }
    }
  }
  // A key with no value and no list items means "empty".
  for (const k of Object.keys(settings)) {
    if (Array.isArray(settings[k]) && settings[k].length === 0) settings[k] = '';
  }
  return settings;
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function newEntry(title) {
  return { title, links: [], tags: [], bullets: [], paragraphs: [] };
}

function addMeta(target, key, value) {
  if (key === 'link') target.links.push(splitPair(value));
  else if (key === 'tags') target.tags = value.split(',').map((t) => t.trim()).filter(Boolean);
  else target[key] = value.trim();
}

export function yearKey(year) {
  if (!year) return -1;
  if (/present|now|current/i.test(year)) return 9999;
  const years = (year.match(/\d{4}/g) || []).map(Number);
  return years.length ? Math.max(...years) : -1;
}

export function parseContent(markdown) {
  const text = markdown.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  let settings = {};
  let body = text;
  const fm = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fm) {
    settings = parseFrontMatter(fm[1]);
    body = text.slice(fm[0].length);
  }

  const intro = [];
  const sections = [];
  let section = null;
  let group = null;
  let entry = null;
  let inMeta = false; // true right after a heading, while "key: value" lines continue

  const currentGroup = () => {
    if (!group) {
      group = { title: '', entries: [] };
      section.groups.push(group);
    }
    return group;
  };

  for (const raw of body.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      let title = h[2].trim();
      if (level === 1) {
        const idMatch = title.match(/\{#([\w-]+)\}\s*$/);
        const id = idMatch ? idMatch[1] : slug(title);
        title = title.replace(/\{#[\w-]+\}\s*$/, '').trim();
        section = { id, heading: title, groups: [], links: [], tags: [], bullets: [], paragraphs: [] };
        sections.push(section);
        group = null;
        entry = null;
      } else if (section && level === 2) {
        group = { title, entries: [] };
        section.groups.push(group);
        entry = null;
      } else if (section && level === 3) {
        entry = newEntry(title);
        currentGroup().entries.push(entry);
      }
      inMeta = true;
      continue;
    }

    if (!line.trim()) { inMeta = false; continue; }

    const target = entry || section;
    if (!target) { intro.push(line.trim()); continue; }

    const meta = line.match(META_KEY);
    if (inMeta && meta) { addMeta(target, meta[1], meta[2]); continue; }

    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) { target.bullets.push(bullet[1]); inMeta = false; continue; }

    if (meta && entry) { addMeta(target, meta[1], meta[2]); continue; } // details after bullets
    target.paragraphs.push(line.trim());
    inMeta = false;
  }

  for (const s of sections) {
    if (s.sort === 'year') {
      for (const g of s.groups) {
        g.entries = g.entries
          .map((e, i) => ({ e, i }))
          .sort((a, b) => yearKey(b.e.year) - yearKey(a.e.year) || a.i - b.i)
          .map(({ e }) => e);
      }
    }
  }

  return {
    settings,
    intro: intro.join(' '),
    sections: sections.filter((s) => String(s.hidden).toLowerCase() !== 'true'),
  };
}

// Minimal inline Markdown: **bold**, *italic*, [text](url), `code`. Input is escaped first.
export function inlineMd(text) {
  if (!text) return '';
  let s = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) =>
    /^(https?:|mailto:|#|\/)/.test(url)
      ? `<a href="${url}"${url.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`
      : label);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>');
  return s;
}
