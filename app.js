(() => {
  'use strict';

  const STORAGE_KEY = 'credencial-demo-v1';
  const CONFIG = window.CREDENCIAL_CONFIG;
  const DEFAULTS = {
    name: 'Nombre Nombre2 Apellido Apellido2',
    rut: '00.000.000-0',
    career: 'INGENIERÍA CIVIL EN INFORMÁTICA E INNOVACIÓN TECNOLÓGICA',
    photo: '',
    seed: Math.floor(Math.random() * 0xffffffff)
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const load = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if ('background' in stored || 'logo' in stored) {
        delete stored.background;
        delete stored.logo;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      }
      return { ...DEFAULTS, ...stored };
    } catch {
      return { ...DEFAULTS };
    }
  };
  let person = load();
  let toastTimer;
  let previousFocus;

  function render() {
    $('#welcomeName').textContent = person.name.trim().split(/\s+/)[0].toLocaleUpperCase('es-CL');
    $('#cardName').textContent = person.name.toLocaleUpperCase('es-CL');
    $('#cardRut').textContent = person.rut;
    $('#cardCareer').textContent = person.career.toLocaleUpperCase('es-CL');
    if (location.hash === '#credencial') $('#pageTitle').textContent = CONFIG.titulo;
    $$('[data-avatar]').forEach((node) => {
      node.replaceChildren();
      if (person.photo) {
        const image = document.createElement('img');
        image.src = person.photo;
        image.alt = 'Foto';
        node.append(image);
      } else {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#i-user');
        icon.append(use);
        node.append(icon);
      }
    });
  }

  function notify(message) {
    const toast = $('#toast');
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2700);
  }

  function closeMenus() {
    $('#drawer').hidden = true;
    $('#profileMenu').hidden = true;
  }

  function closeModal() {
    $('#modal').hidden = true;
    $('#modalBody').replaceChildren();
    if (previousFocus?.isConnected) previousFocus.focus();
  }

  function syncScreen() {
    const credential = location.hash === '#credencial';
    $('#homeScreen').hidden = credential;
    $('#credentialScreen').hidden = !credential;
    $('#pageTitle').textContent = credential ? CONFIG.titulo : 'Mi UDD - Santiago';
    document.body.classList.toggle('credential-active', credential);
    closeMenus();
    window.scrollTo(0, 0);
  }

  function navigate(screen) {
    closeMenus();
    closeModal();
    if (screen === 'credential') {
      if (location.hash !== '#credencial') location.hash = 'credencial';
      else syncScreen();
    } else {
      if (location.hash) location.hash = '';
      else syncScreen();
    }
  }

  function openModal(title) {
    closeMenus();
    previousFocus = document.activeElement;
    $('#modalTitle').textContent = title;
    $('#modal').hidden = false;
    $('#modalClose').focus();
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  // Deliberately decorative: this matrix contains no encoded identity or valid QR payload.
  function drawDemoQR(canvas) {
    const count = 37;
    const cell = 7;
    const quiet = 3;
    const size = (count + quiet * 2) * cell;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    const random = seededRandom(person.seed);
    const cells = Array.from({ length: count }, () => Array.from({ length: count }, () => random() > .53));
    function finder(x, y) {
      for (let row = -1; row <= 7; row++) {
        for (let col = -1; col <= 7; col++) {
          const xx = x + col, yy = y + row;
          if (xx < 0 || yy < 0 || xx >= count || yy >= count) continue;
          cells[yy][xx] = col >= 0 && col < 7 && row >= 0 && row < 7 &&
            (col === 0 || col === 6 || row === 0 || row === 6 ||
              (col >= 2 && col <= 4 && row >= 2 && row <= 4));
        }
      }
    }
    finder(0, 0); finder(count - 7, 0); finder(0, count - 7);
    for (let i = 8; i < count - 8; i++) {
      cells[6][i] = i % 2 === 0;
      cells[i][6] = i % 2 === 0;
    }
    ctx.fillStyle = '#000';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (cells[row][col]) ctx.fillRect((col + quiet) * cell, (row + quiet) * cell, cell, cell);
      }
    }
  }

  // Decorative bars intentionally do not encode the RUT or any usable barcode format.
  function drawDemoBars(canvas) {
    canvas.width = 420;
    canvas.height = 164;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 420, 164);
    ctx.fillStyle = '#000';
    const random = seededRandom(person.seed ^ 0xa5a5a5a5);
    let x = 12;
    while (x < 408) {
      const width = 2 + Math.floor(random() * 5);
      ctx.fillRect(x, 6, width, 142);
      x += width + 2 + Math.floor(random() * 5);
    }
  }

  function showCode(kind) {
    openModal(kind === 'qr' ? 'Código QR' : 'Código de barras');
    const body = $('#modalBody');
    const frame = document.createElement('div');
    frame.className = `code-frame ${kind === 'barcode' ? 'barcode-frame' : ''}`;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    // canvas.setAttribute('aria-label', 'Código visual de demostración, no escaneable');
    frame.append(canvas);
    if (kind === 'barcode') {
      const caption = document.createElement('div');
      caption.className = 'barcode-caption';
      caption.textContent = person.rut.replace(/\D/g, '');
      frame.append(caption);
      drawDemoBars(canvas);
    } else {
      drawDemoQR(canvas);
    }
    const overlay = document.createElement('div');
    overlay.className = 'code-demo-overlay';
    // overlay.textContent = 'NO VÁLIDO';
    frame.append(overlay);
    const note = document.createElement('p');
    note.className = 'code-note';
    // note.textContent = 'Código visual de muestra. No identifica a una persona ni sirve para acceso.';
    body.append(frame, note);
  }

  function formatRut(value) {
    const clean = value.toUpperCase().replace(/[^0-9K]/g, '');
    if (clean.length < 2) return null;
    const body = clean.slice(0, -1);
    const check = clean.slice(-1);
    if (!/^\d{1,8}$/.test(body) || !/^[0-9K]$/.test(check)) return null;
    return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${check}`;
  }

  function resizeImage(file, maxEdge, format) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) return reject(new Error('Selecciona una imagen.'));
      const objectURL = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectURL);
        const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(format, .78));
      };
      image.onerror = () => { URL.revokeObjectURL(objectURL); reject(new Error('No se pudo leer la foto.')); };
      image.src = objectURL;
    });
  }

  function showEditor() {
    openModal('Editar datos');
    const body = $('#modalBody');
    body.innerHTML = `
      <p class="editor-intro">Personaliza esta vista de muestra. La foto y los datos se guardan solo en este navegador.</p>
      <form class="editor-form" id="editorForm">
        <label for="photoInput">Foto</label>
        <div class="asset-control"><img id="photoPreview" class="photo-preview" alt="Vista previa de la foto"><input id="photoInput" type="file" accept="image/*"></div>
        <button id="removePhoto" class="secondary-button" type="button">Quitar foto</button>
        <label for="nameInput">Nombre completo<input id="nameInput" type="text" maxlength="100" autocomplete="name" required></label>
        <label for="rutInput">RUT<input id="rutInput" type="text" maxlength="14" inputmode="text" autocomplete="off" required></label>
        <label for="careerInput">Carrera<input id="careerInput" type="text" maxlength="140" required></label>
        <p id="formError" class="form-error" role="alert"></p>
        <div class="editor-actions"><button class="secondary-button" id="cancelEdit" type="button">Cancelar</button><button class="primary-button" type="submit">Guardar cambios</button></div>
      </form>`;
    $('#nameInput').value = person.name;
    $('#rutInput').value = person.rut;
    $('#careerInput').value = person.career;
    let nextPhoto = person.photo;
    const saveButton = $('#editorForm button[type="submit"]');
    let pendingImages = 0;
    const updatePending = (delta) => {
      pendingImages += delta;
      saveButton.disabled = pendingImages > 0;
    };
    $('#photoPreview').src = person.photo || defaultAvatarData();
    $('#photoInput').addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      updatePending(1);
      try {
        nextPhoto = await resizeImage(file, 600, 'image/jpeg');
        $('#photoPreview').src = nextPhoto;
        $('#formError').textContent = '';
      } catch (error) {
        $('#formError').textContent = error.message;
      } finally {
        updatePending(-1);
      }
    });
    $('#removePhoto').addEventListener('click', () => {
      nextPhoto = '';
      $('#photoInput').value = '';
      $('#photoPreview').src = defaultAvatarData();
    });
    $('#cancelEdit').addEventListener('click', closeModal);
    $('#editorForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = $('#nameInput').value.trim().replace(/\s+/g, ' ');
      const rut = formatRut($('#rutInput').value);
      const career = $('#careerInput').value.trim().replace(/\s+/g, ' ');
      if (!name || !rut || !career) {
        $('#formError').textContent = 'Completa nombre y carrera e ingresa un RUT con dígito verificador.';
        return;
      }
      const updated = { ...person, name, rut, career, photo: nextPhoto };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        $('#formError').textContent = 'No hay espacio para guardar la foto. Prueba con una imagen más pequeña.';
        return;
      }
      person = updated;
      render();
      closeModal();
      notify('Datos guardados en este dispositivo');
    });
  }

  function defaultAvatarData() {
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#e1e5e6"/><circle cx="50" cy="38" r="17" fill="#78909c"/><path d="M19 100c0-25 13-39 31-39s31 14 31 39" fill="#78909c"/></svg>');
  }

  function handleAction(action) {
    if (action === 'credential') navigate('credential');
    else if (action === 'home') navigate('home');
    else if (action === 'editor') showEditor();
    else notify('Servicio disponible en la aplicación oficial');
  }

  document.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (action) handleAction(action.dataset.action);
    if (event.target.closest('.placeholder-action')) notify('Servicio disponible en la aplicación oficial');
    const close = event.target.closest('[data-close]');
    if (close?.dataset.close === 'drawer' || close?.dataset.close === 'profile') closeMenus();
    if (close?.dataset.close === 'modal') closeModal();
  });
  $('#backButton').addEventListener('click', () => navigate('home'));
  $('#menuButton').addEventListener('click', () => {
    $('#profileMenu').hidden = true;
    $('#drawer').hidden = !$('#drawer').hidden;
    if (!$('#drawer').hidden) $('#menuSearch').focus();
  });
  $('#profileButton').addEventListener('click', () => {
    $('#drawer').hidden = true;
    $('#profileMenu').hidden = !$('#profileMenu').hidden;
  });
  $('#allServices').addEventListener('click', () => document.querySelector('.service-grid').scrollIntoView({ behavior: 'smooth' }));
  $('#homeQrButton').addEventListener('click', () => showCode('qr'));
  $('#barcodeButton').addEventListener('click', () => showCode('barcode'));
  $('#qrButton').addEventListener('click', () => showCode('qr'));
  $('#modalClose').addEventListener('click', closeModal);
  $('#menuSearch').addEventListener('input', (event) => {
    const query = event.target.value.trim().toLocaleLowerCase('es-CL');
    $$('.drawer-list button').forEach(button => {
      button.hidden = !button.textContent.toLocaleLowerCase('es-CL').includes(query);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!$('#modal').hidden) closeModal();
      else closeMenus();
    }
  });
  window.addEventListener('hashchange', syncScreen);
  $('#brandLogo').src = CONFIG.logo;
  $('#credentialScreen').style.backgroundImage = `url("${new URL(CONFIG.fondo, document.baseURI).href}")`;
  render();
  syncScreen();
})();
