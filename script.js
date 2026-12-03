/* ============================================================
   EcoMeal — Interaksi Halaman
   Semua fitur bersifat tambahan: tanpa JavaScript, halaman
   tetap terbaca penuh dan semua tautan tetap berfungsi.
   ============================================================ */

'use strict';

(function () {
  // Penanda bahwa JS aktif — mengaktifkan animasi reveal di CSS
  document.documentElement.classList.add('js');

  var prefersReducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Tinggi header (dibaca dari CSS agar tidak ganda definisinya) */
  var headerHeight = function () {
    var value = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--header-h')
    );
    return value || 84;
  };

  /* ---------- Header: berubah gelap setelah halaman digulir ---------- */
  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var update = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 16);
    };

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- Menu mobile: tutup setelah link diklik ---------- */
  function initMobileNav() {
    var toggle = document.getElementById('nav-toggle');
    var label = document.querySelector('.nav-toggle-label');
    if (!toggle || !label) return;

    // Checkbox tidak punya semantik tombol — bantu screen reader & keyboard
    label.setAttribute('tabindex', '0');
    label.setAttribute('role', 'button');
    label.setAttribute('aria-expanded', String(toggle.checked));

    var syncExpanded = function () {
      label.setAttribute('aria-expanded', String(toggle.checked));
    };

    document.querySelectorAll('.site-nav a').forEach(function (link) {
      link.addEventListener('click', function () {
        toggle.checked = false;
        syncExpanded();
      });
    });

    toggle.addEventListener('change', syncExpanded);

    label.addEventListener('keydown', function (event) {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        toggle.checked = !toggle.checked;
        syncExpanded();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.checked) {
        toggle.checked = false;
        syncExpanded();
        label.focus();
      }
    });
  }

  /* ---------- Scrollspy: tandai link nav sesuai section terlihat ---------- */
  function initScrollspy() {
    var sections = document.querySelectorAll('main section[id]');
    var links = document.querySelectorAll('.site-nav a[href^="#"]');
    if (!sections.length || !links.length || !('IntersectionObserver' in window)) return;

    var setActive = function (id) {
      links.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
      });
    };

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      {
        /* Pita deteksi mulai tepat di bawah header tetap */
        rootMargin: '-' + headerHeight() + 'px 0px -55% 0px',
        threshold: 0
      }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* ---------- Reveal: elemen muncul saat masuk layar ---------- */
  function initReveals() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ---------- Counter: statistik berhitung dari nol ---------- */
  function initCounters() {
    var stats = document.querySelector('.stats');
    var numbers = document.querySelectorAll('[data-count]');
    if (!stats || !numbers.length) return;

    var animate = function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      var suffix = el.getAttribute('data-suffix') || '';
      var duration = 1400;
      var start = null;

      var render = function (value) {
        el.textContent = Math.round(value).toLocaleString('en-US') + suffix;
      };

      if (prefersReducedMotion) {
        render(target);
        return;
      }

      var step = function (timestamp) {
        if (start === null) start = timestamp;
        var progress = Math.min((timestamp - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3); /* easeOutCubic */
        render(target * eased);
        if (progress < 1) requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) {
      numbers.forEach(animate);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            numbers.forEach(animate);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.4 }
    );

    observer.observe(stats);
  }

  /* ---------- Form: validasi + pesan sukses (demo, tanpa backend) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setError(field, message) {
    var wrapper = field.closest('.form-field');
    wrapper.classList.toggle('has-error', Boolean(message));
    wrapper.querySelector('.form-msg').textContent = message || '';
  }

  /* Pasang validasi + pesan sukses pada sebuah form */
  function wireForm(form, validators, successEl, buildSuccessMessage) {
    var attempted = false; /* validasi ulang hanya setelah submit pertama */

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      attempted = true;
      successEl.classList.remove('is-visible');

      var firstInvalid = null;
      validators.forEach(function (item) {
        var error = item.check(item.field.value);
        setError(item.field, error);
        if (error && !firstInvalid) firstInvalid = item.field;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      successEl.textContent = buildSuccessMessage();
      successEl.classList.add('is-visible');
      form.reset();
      attempted = false;
    });

    /* Perbaiki pesan error begitu pengguna mengetik lagi */
    validators.forEach(function (item) {
      item.field.addEventListener('input', function () {
        if (attempted) setError(item.field, item.check(item.field.value));
      });
    });
  }

  function initForms() {
    // Form kontak
    var contactForm = document.getElementById('contact-form');
    if (contactForm) {
      wireForm(
        contactForm,
        [
          {
            field: contactForm.querySelector('#cf-name'),
            check: function (v) {
              return v.trim() ? '' : 'Please enter your name.';
            }
          },
          {
            field: contactForm.querySelector('#cf-email'),
            check: function (v) {
              return EMAIL_RE.test(v.trim())
                ? ''
                : 'Please enter a valid email address.';
            }
          },
          {
            field: contactForm.querySelector('#cf-message'),
            check: function (v) {
              return v.trim().length >= 10
                ? ''
                : 'Message should be at least 10 characters.';
            }
          }
        ],
        contactForm.querySelector('.form-success'),
        function () {
          var firstName = contactForm
            .querySelector('#cf-name')
            .value.trim()
            .split(/\s+/)[0];
          return 'Thanks, ' + firstName + "! We'll get back to you within 24 hours.";
        }
      );
    }

    // Form join (pesan suksesnya berada di luar form)
    var joinForm = document.getElementById('join-form');
    if (joinForm) {
      wireForm(
        joinForm,
        [
          {
            field: joinForm.querySelector('#jf-email'),
            check: function (v) {
              return EMAIL_RE.test(v.trim())
                ? ''
                : 'Please enter a valid email address.';
            }
          }
        ],
        document.querySelector('#join .form-success'),
        function () {
          return 'Welcome aboard! Check your inbox to confirm your membership.';
        }
      );
    }
  }

  /* ---------- Toast bersama: teks + aksi opsional (mis. Undo) ---------- */
  var toastEl = null;
  var toastTimer = null;

  function showToast(text, actionLabel, onAction) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.appendChild(document.createElement('span'));

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'toast-action';
      toastEl.appendChild(button);

      document.body.appendChild(toastEl);
    }

    var textEl = toastEl.children[0];
    var actionEl = toastEl.children[1];

    textEl.textContent = text;

    if (actionLabel && typeof onAction === 'function') {
      actionEl.textContent = actionLabel;
      actionEl.style.display = '';
      actionEl.onclick = function () {
        onAction();
        hideToast();
      };
    } else {
      actionEl.style.display = 'none';
      actionEl.onclick = null;
    }

    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, actionLabel ? 5000 : 3500);
  }

  function hideToast() {
    if (toastEl) toastEl.classList.remove('is-shown');
  }

  /* ---------- Tombol Rescue: toast + scroll ke bagian Join ---------- */
  function initRescueButtons() {
    var cards = document.querySelector('.cards');
    var joinSection = document.getElementById('join');
    if (!cards || !joinSection) return;

    cards.addEventListener('click', function (event) {
      var button = event.target.closest('.btn-rescue');
      if (!button) return;

      var name = button.closest('.card').querySelector('h3').textContent;
      showToast(name + ' added to your rescue list — join to check out!');

      joinSection.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    });
  }

  /* ---------- Footer: tahun otomatis ---------- */
  function initYear() {
    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* ---------- Gambar: fallback saat gagal dimuat (mis. offline) ---------- */

  /* Ikon SVG statis — aman untuk innerHTML (bukan konten pengguna) */
  var FORK_SVG =
    '<svg viewBox="5 0 10 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M6.5 2v7c0 1.1.9 2 2 2h3a2 2 0 0 0 2-2V2"/><path d="M10 2v20"/></svg>';
  var X_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M6 6l12 12M18 6L6 18"/></svg>';

  function attachImageFallback(img) {
    var handleBroken = function () {
      var wrapper = img.parentElement;
      wrapper.classList.add('is-broken');

      // Alt text dipindah ke span agar tetap terbaca di atas gradasi
      if (img.alt) {
        var caption = document.createElement('span');
        caption.textContent = img.alt;
        wrapper.appendChild(caption);
      }
      img.remove();
    };

    // Tangani gambar yang sudah gagal sebelum listener terpasang
    if (img.complete && img.naturalWidth === 0) handleBroken();
    img.addEventListener('error', handleBroken);
  }

  function initImageFallback() {
    document
      .querySelectorAll('.about-media img, .card-img img')
      .forEach(attachImageFallback);
  }

  /* ---------- Menu buatan sendiri: tambah, simpan, hapus ----------
     Data disimpan di localStorage sehingga tetap ada setelah
     halaman dimuat ulang. Semua konten pengguna dimasukkan lewat
     textContent (bukan innerHTML) agar aman. */
  function initMenuManager() {
    var cards = document.querySelector('.cards');
    var addTile = document.getElementById('open-add-menu');
    var modal = document.getElementById('add-menu-modal');
    var form = document.getElementById('add-menu-form');
    if (!cards || !addTile || !modal || !form) return;

    var STORAGE_KEY = 'ecomeal-user-menus';

    var loadMenus = function () {
      try {
        var data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(data) ? data : [];
      } catch (e) {
        return []; /* data rusak — mulai dari kosong */
      }
    };

    var menus = loadMenus();

    var saveMenus = function () {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(menus));
      } catch (e) {
        /* localStorage bisa terkunci (mis. mode privat) — abaikan */
      }
    };

    /* 79000 -> "Rp 79.000" */
    var formatRupiah = function (value) {
      return 'Rp ' + Number(value).toLocaleString('id-ID');
    };

    /* Bangun elemen kartu dari data menu */
    var createCard = function (menu) {
      var card = document.createElement('article');
      card.className = 'card user-card reveal is-visible';

      var imgWrap = document.createElement('div');
      imgWrap.className = 'card-img';

      if (menu.img) {
        var img = document.createElement('img');
        img.src = menu.img;
        img.alt = menu.name;
        img.loading = 'lazy';
        attachImageFallback(img);
        imgWrap.appendChild(img);
      } else {
        var empty = document.createElement('span');
        empty.className = 'card-img-empty';
        empty.setAttribute('aria-hidden', 'true');
        empty.innerHTML = FORK_SVG;
        imgWrap.appendChild(empty);
      }

      if (menu.badge) {
        var badge = document.createElement('span');
        badge.className = 'card-badge';
        badge.textContent = menu.badge;
        imgWrap.appendChild(badge);
      }

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'card-delete';
      del.setAttribute('aria-label', 'Delete menu ' + menu.name);
      del.innerHTML = X_SVG;
      del.addEventListener('click', function () {
        removeMenu(menu.id);
      });
      imgWrap.appendChild(del);

      var body = document.createElement('div');
      body.className = 'card-body';

      var title = document.createElement('h3');
      title.textContent = menu.name;

      var desc = document.createElement('p');
      desc.className = 'card-desc';
      desc.textContent = menu.desc;

      var priceLine = document.createElement('p');
      priceLine.className = 'card-price-line';

      if (menu.oldPrice > 0) {
        var old = document.createElement('s');
        old.className = 'card-price-old';
        old.textContent = formatRupiah(menu.oldPrice);
        priceLine.appendChild(old);
      }

      var price = document.createElement('strong');
      price.className = 'card-price';
      price.textContent = formatRupiah(menu.price);
      priceLine.appendChild(price);

      var rescueBtn = document.createElement('button');
      rescueBtn.type = 'button';
      rescueBtn.className = 'btn-join btn-rescue btn-join--block';
      rescueBtn.textContent = 'Rescue This Box';

      body.append(title, desc, priceLine, rescueBtn);
      card.append(imgWrap, body);
      return card;
    };

    /* Gambar ulang semua kartu pengguna (kartu statis tidak disentuh) */
    var render = function (animateLast) {
      cards.querySelectorAll('.user-card').forEach(function (el) {
        el.remove();
      });

      menus.forEach(function (menu, i) {
        var card = createCard(menu);
        if (animateLast && i === menus.length - 1) {
          card.classList.add('is-new');
        }
        cards.insertBefore(card, addTile);
      });
    };

    var removeMenu = function (id) {
      var index = menus.findIndex(function (m) {
        return m.id === id;
      });
      if (index === -1) return;

      var removed = menus[index];
      var removedAt = index;

      menus.splice(index, 1);
      saveMenus();
      render();

      showToast('"' + removed.name + '" deleted.', 'Undo', function () {
        menus.splice(Math.min(removedAt, menus.length), 0, removed);
        saveMenus();
        render();
      });
    };

    /* --- Buka/tutup modal --- */
    var openModal = function () {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      form.querySelector('#am-name').focus();
    };

    var closeModal = function () {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      addTile.focus();
    };

    addTile.addEventListener('click', openModal);

    modal.querySelectorAll('[data-close-modal]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && modal.classList.contains('is-open')) {
        closeModal();
      }
    });

    /* Tab tetap berada di dalam modal (focus trap sederhana) */
    modal.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;

      var focusables = Array.prototype.filter.call(
        modal.querySelectorAll('button, input, textarea'),
        function (el) {
          return el.offsetParent !== null;
        }
      );
      if (!focusables.length) return;

      var first = focusables[0];
      var last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    /* --- Validasi + simpan menu baru --- */
    var fields = {
      name: form.querySelector('#am-name'),
      desc: form.querySelector('#am-desc'),
      oldPrice: form.querySelector('#am-old-price'),
      price: form.querySelector('#am-price'),
      img: form.querySelector('#am-img'),
      badge: form.querySelector('#am-badge')
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var name = fields.name.value.trim();
      var desc = fields.desc.value.trim();
      var oldPrice = fields.oldPrice.value ? parseFloat(fields.oldPrice.value) : 0;
      var price = parseFloat(fields.price.value);
      var img = fields.img.value.trim();
      var badge = fields.badge.value.trim();

      var checks = [
        { field: fields.name, msg: name ? '' : 'Please enter the menu name.' },
        { field: fields.desc, msg: desc ? '' : 'Please add a short description.' },
        {
          field: fields.price,
          msg: !isNaN(price) && price > 0 ? '' : 'Please enter a valid price.'
        },
        {
          field: fields.img,
          msg: !img || /^https?:\/\/\S+$/i.test(img)
            ? ''
            : 'Image URL must start with http:// or https://'
        }
      ];

      var firstInvalid = null;
      checks.forEach(function (item) {
        setError(item.field, item.msg);
        if (item.msg && !firstInvalid) firstInvalid = item.field;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      menus.push({
        id: 'menu-' + Date.now(),
        name: name,
        desc: desc,
        oldPrice: oldPrice > 0 ? oldPrice : 0,
        price: price,
        img: img,
        badge: badge
      });
      saveMenus();
      render(true);

      form.reset();
      closeModal();

      showToast('"' + name + '" added to the menu!');

      /* Gulir ke kartu yang baru dibuat */
      var newCard = cards.querySelector('.user-card.is-new');
      if (newCard) {
        newCard.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'center'
        });
      }
    });

    /* Tampilkan menu tersimpan saat halaman dibuka */
    render();
  }

  /* Script dimuat dengan "defer" — DOM sudah siap saat dieksekusi */
  initHeader();
  initMobileNav();
  initScrollspy();
  initReveals();
  initCounters();
  initForms();
  initRescueButtons();
  initYear();
  initImageFallback();
  initMenuManager();
})();
