(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const mode = $('#mode');
  const dialog = $('dialog');
  const query = $('#query');
  const topic = $('#topic');
  const reset = $('#reset');
  const strings = all('[data-id]').map(el => [el, el.textContent, el.dataset.id]);
  const figures = all('.preview img').map(img => [img, img.alt, img.dataset.altId]);
  const t = (en, id) => root.lang === 'id' ? id : en;

  function preference(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch { /* Settings still work in a private browsing session. */ }
  }

  function setTheme(dark) {
    root.classList.toggle('dark', dark);
    mode.setAttribute('aria-pressed', String(dark));
    $('meta[name="theme-color"]').content = dark ? '#17191c' : '#ffffff';
  }

  const normalize = str => str.normalize('NFKC').toLowerCase()
    .replace(/[.,:–—-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const groups = all('.group').map(group => {
    const year = group.querySelector('.year').textContent;
    const papers = Array.from(group.querySelectorAll('.paper'), article => {
      const metadata = Array.from(article.querySelectorAll('h3, .authors, .venue'), el => el.textContent);
      const url = article.querySelector('h3 a').href;
      return {
        article,
        topics: article.dataset.topics.split(' '),
        index: normalize([year, year === 'Undated' ? 'tanpa tahun' : '', ...metadata, url].join(' '))
      };
    });
    return { group, papers };
  });
  // Use the same paper nodes for citation order and the full year-by-year list.
  const ranked = $('#ranked');
  const topPapers = all('.highlight[data-paper]').map(item => {
    const article = document.getElementById(item.dataset.paper);
    const originalPlace = document.createComment(article.id);
    article.before(originalPlace);
    return { article, originalPlace };
  });
  function search() {
    const selected = topic.value === 'featured';
    if (selected && ranked.hidden) {
      ranked.append(...topPapers.map(p => p.article));
    } else if (!selected && !ranked.hidden) {
      for (const { article, originalPlace } of topPapers) originalPlace.after(article);
    }
    ranked.hidden = !selected;
    const words = normalize(query.value).split(' ').filter(Boolean);
    let count = 0;
    for (const { group, papers } of groups) {
      const previous = count;
      for (const { article, topics, index } of papers) {
        article.hidden = !(topic.value === 'all' || topics.includes(topic.value)) ||
          !words.every(word => index.includes(word));
        if (!article.hidden) count++;
      }
      group.hidden = selected || count === previous;
    }
    reset.hidden = topic.value === 'all' && !query.value;
    $('#matches').textContent = reset.hidden ? '' : count === 0
      ? t('No matches. Try another search or reset the filters.', 'Tidak ada hasil. Ubah kata kunci atau atur ulang filter.')
      : t(count + (count === 1 ? ' result' : ' results'), count + ' hasil');
  }

  function setLanguage(lang) {
    root.lang = lang === 'id' ? 'id' : 'en';
    document.title = 'Hilmil Pradana — ' + t('Computer Vision & Machine Learning', 'Visi Komputer dan Pembelajaran Mesin');
    for (const [el, en, id] of strings) el.textContent = t(en, id);
    for (const [img, en, id] of figures) {
      img.alt = t(en, id);
      img.parentElement.setAttribute('aria-label', t('Enlarge figure. ', 'Perbesar gambar. ') + img.alt);
    }
    for (const btn of all('.preferences [lang]')) btn.setAttribute('aria-pressed', String(btn.lang === root.lang));
    $('nav').setAttribute('aria-label', t('Main', 'Utama'));
    mode.setAttribute('aria-label', t('Dark mode', 'Mode gelap'));
    query.placeholder = t('Title, author, venue or year', 'Judul, penulis, jurnal, atau tahun');
    query.setAttribute('aria-label', t('Search publications', 'Cari publikasi'));
    topic.setAttribute('aria-label', t('Filter publications', 'Filter publikasi'));
    $('dialog button').setAttribute('aria-label', t('Close', 'Tutup'));
    search();
  }

  mode.addEventListener('click', () => {
    const dark = !root.classList.contains('dark');
    setTheme(dark);
    preference('theme', dark ? 'dark' : 'light');
  });
  for (const btn of all('.preferences [lang]')) {
    btn.addEventListener('click', () => {
      preference('lang', btn.lang);
      setLanguage(btn.lang);
    });
  }

  // Native links still open the figure file when JavaScript is unavailable.
  for (const [img] of figures) {
    const link = img.parentElement;
    link.addEventListener('click', e => {
      if (!dialog.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const full = $('dialog img');
      full.src = img.src;
      full.alt = img.alt;
      const caption = $('#caption');
      caption.textContent = img.alt;
      const credit = document.createElement('div');
      credit.append(document.getElementById(link.dataset.credit).content.cloneNode(true));
      credit.querySelectorAll('[data-id]').forEach(el => el.textContent = t(el.textContent, el.dataset.id));
      caption.append(credit);
      dialog.showModal();
    });
  }
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });

  function clearSearch() {
    query.value = '';
    topic.value = 'all';
    search();
  }
  reset.addEventListener('click', () => { clearSearch(); query.focus(); });
  query.addEventListener('input', search);
  topic.addEventListener('change', search);
  all('a[href="#publications"]').forEach(a => a.addEventListener('click', clearSearch));
  function revealLinkedPaper() {
    const article = document.getElementById(location.hash.slice(1));
    if (article?.matches('.paper[hidden]')) {
      clearSearch();
      article.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', revealLinkedPaper);
  window.addEventListener('pageshow', () => { search(); revealLinkedPaper(); });

  for (const btn of all('.resources button')) {
    const target = document.getElementById(btn.getAttribute('aria-controls'));
    btn.hidden = false;
    btn.addEventListener('click', () => {
      target.hidden = !target.hidden;
      btn.setAttribute('aria-expanded', String(!target.hidden));
    });
  }
  for (const btn of all('.copy')) {
    const label = btn.querySelector('span');
    const text = btn.nextElementSibling;
    let timer;
    btn.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(text.textContent);
        label.textContent = t('Copied', 'Tersalin');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(text);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        label.textContent = t('Selected. Press Ctrl or ⌘ + C', 'Teks dipilih. Tekan Ctrl atau ⌘ + C');
      }
      timer = setTimeout(() => label.textContent = t('Copy citation', 'Salin sitasi'), 2500);
    });
  }
  $('#year').textContent = new Date().getFullYear();
  setTheme(preference('theme') === 'dark');
  setLanguage(preference('lang'));
  $('.preferences').hidden = false;
  $('.controls').hidden = false;
})();
