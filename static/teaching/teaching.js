/* Enhancements for the five server-rendered teaching pages. */
(() => {
  'use strict';
  const root = document.getElementById('tt');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));

  // Keep the main links from navbar.html, including any future site changes.
  function navigation() {
    const main = document.querySelector('body > #fw-site-nav');
    const navLinks = main?.querySelector('.nav-links');
    const items = [];
    if (navLinks) {
      const teachingPath = find('#sections a').pathname;
      for (const a of navLinks.querySelectorAll('a')) {
        if (a.pathname === teachingPath) a.setAttribute('aria-current', 'true');
      }
      navLinks.id ||= 'tt-main-links';
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'tt-menu';
      button.setAttribute('aria-label', 'Main menu');
      button.setAttribute('aria-controls', navLinks.id);
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
      main.insertBefore(button, navLinks);
      main.classList.add('tt-enhanced');
      items.push([button, navLinks]);
    }
    items.push([find('#open-sections'), find('#sections')]);
    root.classList.add('enhanced');

    function toggle([button, links], open) {
      button.setAttribute('aria-expanded', String(open));
      links.classList.toggle('open', open);
    }
    const close = () => items.forEach(item => toggle(item, false));
    for (const item of items) {
      const [button] = item;
      button.addEventListener('click', () => {
        const open = button.getAttribute('aria-expanded') === 'false';
        close();
        toggle(item, open);
      });
    }
    document.addEventListener('click', e => {
      if (!items.some(([button]) => button.contains(e.target))) close();
    });
    document.addEventListener('focusin', e => {
      items.forEach(item => {
        if (!item.some(el => el.contains(e.target))) toggle(item, false);
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const current = items.find(([button]) => button.getAttribute('aria-expanded') === 'true');
      if (current) {
        close();
        current[0].focus();
      }
    });
    window.addEventListener('pageshow', close);
    for (const size of [800, 960]) {
      window.matchMedia('(max-width: ' + size + 'px)').addEventListener?.('change', close);
    }
  }

  function photographs() {
    const dialog = find('#tt-gallery-dialog');
    const images = all('.photo img');
    if (!dialog || !images.length) return;
    const viewer = find('#previewphoto');
    let index = 0;

    const show = step => {
      index = (index + step + images.length) % images.length;
      images.forEach((img, i) => { img.hidden = i !== index; });
      const current = images[index];
      find('#caption').textContent = current.dataset.cap;
      find('#fullcap').textContent = current.dataset.cap;
      find('#index').textContent = (index + 1) + ' / ' + images.length;
      viewer.src = current.src;
      viewer.alt = current.alt;
    };
    all('.next, .back').forEach(b => {
      b.hidden = images.length < 2;
      b.addEventListener('click', () => show(b.classList.contains('next') ? 1 : -1));
    });
    find('#enlarge').addEventListener('click', () => {
      show(0);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else window.open(viewer.src, '_blank', 'noopener');
    });
    find('#close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });
    root.addEventListener('keydown', e => {
      if (!dialog.open && !e.target.closest('.gallery')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    all('dialog img, .photo').forEach(el => {
      let start;
      el.addEventListener('touchstart', e => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      }, {passive:true});
      el.addEventListener('touchend', e => {
        if (!start) return;
        const end = e.changedTouches[0];
        const dx = end.clientX - start.clientX;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
          show(dx < 0 ? 1 : -1);
        }
        start = null;
      }, {passive:true});
    });
  }

  function courses() {
    const lang = find('#lang');
    if (!lang) return;
    lang.closest('label').hidden = false;
    function filter() {
      for (const section of all('.courses')) {
        let first = true;
        for (const row of section.querySelectorAll('[data-language]')) {
          row.hidden = !row.dataset.language.includes(lang.value);
          row.classList.toggle('first', !row.hidden && first);
          if (!row.hidden) first = false;
        }
        section.hidden = first;
      }
    }
    lang.addEventListener('change', filter);
    window.addEventListener('pageshow', filter);
    filter();
  }

  function theses() {
    const search = find('#search');
    if (!search) return;
    const rows = all('#titles .entry');
    const degree = find('#degree');
    const more = find('#more');
    const limit = 6;
    find('.filters').hidden = false;
    let expanded = false;
    function filter() {
      const words = search.value.toLowerCase().trim().split(/\s+/);
      let count = 0;
      for (const row of rows) {
        const text = Array.from(row.children, e => e.textContent.toLowerCase()).join(' ');
        const match = (!degree.value || degree.value === row.dataset.degree) &&
                      words.every(word => text.includes(word));
        if (match) count++;
        row.hidden = !match || (!expanded && count > limit);
      }
      find('#matches').textContent = count === rows.length ? count + ' titles' : count + ' of ' + rows.length + ' titles';
      find('#empty').hidden = count > 0;
      more.hidden = count <= limit;
      more.setAttribute('aria-expanded', String(expanded));
      more.textContent = expanded ? 'Show fewer titles' : 'View all ' + count + ' titles';
    }
    const refresh = () => { expanded = false; filter(); };
    search.addEventListener('input', refresh);
    degree.addEventListener('change', refresh);
    find('#reset').addEventListener('click', () => {
      degree.value = search.value = '';
      refresh();
      search.focus();
    });
    more.setAttribute('aria-controls', 'titles');
    more.addEventListener('click', () => {
      expanded = !expanded;
      filter();
      if (!expanded) find('.catalog').scrollIntoView({block:'start'});
    });
    // Preserve the original direct link to the graduate list.
    if (new URLSearchParams(location.search).get('tab') === 'pg') {
      expanded = true;
      find('.catalog').scrollIntoView({block:'start'});
    }
    window.addEventListener('pageshow', filter);
    filter();
  }

  const assistantButton = document.getElementById('fma-open');
  if (assistantButton) {
    const label = assistantButton.textContent.trim();
    assistantButton.setAttribute('aria-label', label);
    assistantButton.title = label;
  }

  navigation();
  photographs();
  courses();
  theses();
})();
