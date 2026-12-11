/**
 * Kits Digitales de Navidad — Interactividad de la Página de Ventas
 * - Carrusel de imágenes con botones (Anterior/Siguiente), puntos y soporte táctil (swipe)
 * - Acordeón de Preguntas Frecuentes accesible
 * - Botones de compra preparados para Hotmart (sin enlaces falsos ni simulación de compra)
 */

document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================================
     1. CARRUSEL DE IMÁGENES (BOTONES + DESLIZAMIENTO CON EL DEDO EN CELULAR)
     ======================================================================== */
  const track = document.querySelector('[data-carousel-track]');
  const slides = Array.from(document.querySelectorAll('[data-carousel-slide]'));
  const prevBtn = document.querySelector('[data-carousel-prev]');
  const nextBtn = document.querySelector('[data-carousel-next]');
  const dots = Array.from(document.querySelectorAll('[data-carousel-dot]'));
  const viewport = document.querySelector('[data-carousel-viewport]');

  if (track && slides.length > 0) {
    let currentIndex = 0;
    const totalSlides = slides.length;

    function goToSlide(index) {
      if (index < 0) {
        currentIndex = totalSlides - 1;
      } else if (index >= totalSlides) {
        currentIndex = 0;
      } else {
        currentIndex = index;
      }

      track.style.transform = `translateX(-${currentIndex * 100}%)`;

      slides.forEach((slide, idx) => {
        slide.setAttribute('aria-hidden', idx !== currentIndex ? 'true' : 'false');
      });

      dots.forEach((dot, idx) => {
        dot.setAttribute('aria-selected', idx === currentIndex ? 'true' : 'false');
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));
    }

    dots.forEach((dot, idx) => {
      dot.addEventListener('click', () => goToSlide(idx));
    });

    // Soporte para deslizar con el dedo en celular (Touch Swipe)
    let touchStartX = 0;
    let touchEndX = 0;
    let isSwiping = false;

    if (viewport) {
      viewport.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchEndX = touchStartX;
            isSwiping = true;
          }
        },
        { passive: true }
      );

      viewport.addEventListener(
        'touchmove',
        (e) => {
          if (!isSwiping || e.touches.length !== 1) return;
          touchEndX = e.touches[0].clientX;
        },
        { passive: true }
      );

      viewport.addEventListener('touchend', () => {
        if (!isSwiping) return;
        const deltaX = touchEndX - touchStartX;
        const swipeThreshold = 42;

        if (deltaX < -swipeThreshold) {
          goToSlide(currentIndex + 1);
        } else if (deltaX > swipeThreshold) {
          goToSlide(currentIndex - 1);
        }
        isSwiping = false;
      });
    }
  }

  /* ========================================================================
     1B. CARROSSÉIS CONTÍNUOS DOS CARDS DO KIT COMPLETO (2 CARROSSÉIS INDEPENDENTES)
     - Carrossel 1: Itens 1, 2 e 3 (Vila Natalina e coleções de casinhas)
     - Carrossel 2: Itens 4 e 5 (Recortes decorativos e 25 cartões-postais)
     Passam devagar para o lado em loop infinito, pausam ao passar o mouse ou
     tocar/arrastar e permitem navegar manualmente pelos botões ou arraste.
     ======================================================================== */
  const kitCarousels = Array.from(document.querySelectorAll('[data-kit-carousel]'));

  kitCarousels.forEach((kitCarousel) => {
    const kitViewport = kitCarousel.querySelector('[data-kit-carousel-viewport]');
    const kitTrack = kitCarousel.querySelector('[data-kit-carousel-track]');
    const kitPrevBtn = kitCarousel.querySelector('[data-kit-carousel-prev]');
    const kitNextBtn = kitCarousel.querySelector('[data-kit-carousel-next]');

    if (!kitViewport || !kitTrack) return;

    const originalCards = Array.from(kitTrack.children);

    if (originalCards.length > 1) {
      // Clona o mínimo necessário conforme a quantidade de itens para garantir loop infinito leve em qualquer tela
      const cloneCycles = originalCards.length <= 2 ? 3 : originalCards.length <= 4 ? 2 : 1;
      const fragment = document.createDocumentFragment();
      for (let cycle = 0; cycle < cloneCycles; cycle++) {
        originalCards.forEach((card) => {
          const clone = card.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          fragment.appendChild(clone);
        });
      }
      kitTrack.appendChild(fragment);

      const firstOriginal = originalCards[0];
      const firstClone = kitTrack.children[originalCards.length];

      let loopWidth = 0;
      let stepWidth = 0;
      let offset = 0;
      let lastTimestamp = null;
      let isHoverPaused = false;
      let isDragging = false;
      let isVisible = true;
      let rafId = null;
      let resumeAfterTimestamp = 0;

      // Animação suave ao clicar em Anterior / Próximo
      let tweenStart = 0;
      let tweenFrom = 0;
      let tweenTo = 0;
      let tweenDuration = 480;
      let isTweening = false;

      const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function measureLoop() {
        loopWidth = firstClone.offsetLeft - firstOriginal.offsetLeft;
        const secondOriginal = originalCards[1];
        stepWidth = secondOriginal
          ? secondOriginal.offsetLeft - firstOriginal.offsetLeft
          : firstOriginal.offsetWidth;
        normalizeOffset();
      }

      function normalizeOffset() {
        if (loopWidth <= 0) return;
        offset = ((offset % loopWidth) + loopWidth) % loopWidth;
      }

      function renderTrack() {
        const visualOffset =
          loopWidth > 0 ? ((offset % loopWidth) + loopWidth) % loopWidth : offset;
        kitTrack.style.transform = `translate3d(${-visualOffset}px, 0, 0)`;
      }

      function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }

      function ensureRunning() {
        if (rafId === null && isVisible && !document.hidden) {
          lastTimestamp = null;
          rafId = window.requestAnimationFrame(tick);
        }
      }

      function stopRunning() {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      function nudgeBy(direction) {
        if (loopWidth <= 0 || stepWidth <= 0) measureLoop();
        isTweening = true;
        tweenStart = performance.now();
        tweenFrom = offset;
        tweenTo = offset + direction * stepWidth;
        resumeAfterTimestamp = tweenStart + tweenDuration + 1200;
        ensureRunning();
      }

      function tick(now) {
        if (!isVisible || document.hidden) {
          rafId = null;
          return;
        }

        if (lastTimestamp === null) {
          lastTimestamp = now;
        }
        const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
        lastTimestamp = now;

        if (loopWidth <= 0) {
          measureLoop();
        }

        if (isTweening) {
          const progress = Math.min((now - tweenStart) / tweenDuration, 1);
          const eased = easeInOutCubic(progress);
          offset = tweenFrom + (tweenTo - tweenFrom) * eased;
          if (progress >= 1) {
            isTweening = false;
            normalizeOffset();
          }
          renderTrack();
        } else if (
          !prefersReducedMotion &&
          !isHoverPaused &&
          !isDragging &&
          now >= resumeAfterTimestamp &&
          loopWidth > 0
        ) {
          const speedPxPerSec = window.innerWidth <= 900 ? 30 : 38;
          offset += speedPxPerSec * dt;
          normalizeOffset();
          renderTrack();
        }

        rafId = window.requestAnimationFrame(tick);
      }

      // Só anima o carrossel quando estiver visível na tela (economiza CPU/bateria no celular)
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              isVisible = entry.isIntersecting;
              if (isVisible) {
                measureLoop();
                ensureRunning();
              } else {
                stopRunning();
              }
            });
          },
          { rootMargin: '180px 0px' }
        );
        observer.observe(kitCarousel);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopRunning();
        } else {
          ensureRunning();
        }
      });

      // Pausa ao passar o mouse no computador (ignora toques no celular para não travar após o toque)
      kitViewport.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          isHoverPaused = true;
        }
      });
      kitViewport.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') {
          isHoverPaused = false;
        }
      });

      // Arraste com mouse ou dedo (touch)
      let dragStartX = 0;
      let dragStartY = 0;
      let dragStartOffset = 0;
      let dragAxisLocked = null;

      kitViewport.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        isTweening = false;
        isDragging = true;
        dragAxisLocked = null;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragStartOffset = offset;
        kitViewport.classList.add('is-dragging');
        if (e.pointerType === 'mouse' && kitViewport.setPointerCapture) {
          kitViewport.setPointerCapture(e.pointerId);
        }
      });

      kitViewport.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;

        if (dragAxisLocked === null) {
          if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
            dragAxisLocked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          } else {
            return;
          }
        }

        if (dragAxisLocked === 'x') {
          offset = dragStartOffset - dx;
          normalizeOffset();
          renderTrack();
        }
      });

      function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        dragAxisLocked = null;
        kitViewport.classList.remove('is-dragging');
        resumeAfterTimestamp = performance.now() + 1200;
      }

      kitViewport.addEventListener('pointerup', endDrag);
      kitViewport.addEventListener('pointercancel', endDrag);

      if (kitPrevBtn) {
        kitPrevBtn.addEventListener('click', () => nudgeBy(-1));
      }

      if (kitNextBtn) {
        kitNextBtn.addEventListener('click', () => nudgeBy(1));
      }

      window.addEventListener('resize', measureLoop);
      window.addEventListener('load', measureLoop);
      measureLoop();
      ensureRunning();
    }
  });

  /* ========================================================================
     1C. EFECTO DE ZOOM FUERTE AL HACER CLIC / TOCAR EN CARDS Y FOTOS PRINCIPALES
     Funciona en los 5 cards del kit, en la foto principal (.hero-figure) y en
     la foto de presentación de moldes (.presentation-visual).
     ======================================================================== */
  const zoomableCards = Array.from(document.querySelectorAll('.kit-items-grid .kit-item-card'));
  const zoomablePhotos = Array.from(document.querySelectorAll('.hero-figure, .presentation-visual'));
  const allZoomables = [...zoomableCards, ...zoomablePhotos];

  if (allZoomables.length > 0) {
    const backdrop = document.createElement('div');
    backdrop.className = 'kit-zoom-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-hidden', 'true');

    const stage = document.createElement('div');
    stage.className = 'kit-zoom-stage';
    backdrop.appendChild(stage);

    const closeHint = document.createElement('p');
    closeHint.className = 'kit-zoom-close-hint';
    closeHint.textContent = 'Toca o haz clic nuevamente para volver';
    backdrop.appendChild(closeHint);

    document.body.appendChild(backdrop);

    let activeSourceEl = null;

    function closeZoom() {
      if (!backdrop.classList.contains('is-open')) return;
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-kit-zoom-open');
      if (activeSourceEl) {
        activeSourceEl.setAttribute('aria-expanded', 'false');
        activeSourceEl = null;
      }
    }

    function openZoom(el) {
      stage.innerHTML = '';

      if (el.classList.contains('kit-item-card')) {
        const cloned = el.cloneNode(true);
        cloned.removeAttribute('tabindex');
        cloned.removeAttribute('aria-expanded');
        cloned.setAttribute('aria-label', 'Haz clic para volver al tamaño normal');
        stage.appendChild(cloned);
      } else {
        const sourceImg = el.querySelector('img');
        if (!sourceImg) return;
        const box = document.createElement('div');
        box.className = 'kit-zoom-photo-box';
        box.setAttribute('aria-label', 'Haz clic para volver al tamaño normal');

        const zoomImg = document.createElement('img');
        zoomImg.src = sourceImg.getAttribute('src');
        zoomImg.alt = sourceImg.alt || '';
        box.appendChild(zoomImg);

        const caption = el.querySelector('.presentation-visual-caption');
        if (caption && caption.textContent.trim()) {
          const capEl = document.createElement('p');
          capEl.className = 'kit-zoom-photo-caption';
          capEl.textContent = caption.textContent.trim();
          box.appendChild(capEl);
        }

        stage.appendChild(box);
      }

      activeSourceEl = el;
      el.setAttribute('aria-expanded', 'true');
      backdrop.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-kit-zoom-open');

      window.requestAnimationFrame(() => {
        backdrop.classList.add('is-open');
      });
    }

    const pillMarkup =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg><span>Ampliar</span>';

    allZoomables.forEach((el) => {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-expanded', 'false');

      const pillHost = el.classList.contains('kit-item-card')
        ? el.querySelector('.kit-item-media')
        : el;

      if (pillHost && !pillHost.querySelector('.kit-zoom-pill')) {
        const pill = document.createElement('span');
        pill.className = 'kit-zoom-pill';
        pill.setAttribute('aria-hidden', 'true');
        pill.innerHTML = pillMarkup;
        pillHost.appendChild(pill);
      }

      el.addEventListener('click', () => {
        if (backdrop.classList.contains('is-open') && activeSourceEl === el) {
          closeZoom();
        } else {
          openZoom(el);
        }
      });

      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openZoom(el);
        }
      });
    });

    // Tocar o hacer clic en el elemento ampliado o en el fondo vuelve suavemente al tamaño normal
    backdrop.addEventListener('click', () => {
      closeZoom();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeZoom();
      }
    });
  }

  /* ========================================================================
     2. ACORDEÓN DE PREGUNTAS FRECUENTES
     ======================================================================== */
  const faqButtons = document.querySelectorAll('.faq-question');

  faqButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const answer = item.querySelector('.faq-answer');
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';

      btn.setAttribute('aria-expanded', !isExpanded ? 'true' : 'false');
      item.classList.toggle('is-open', !isExpanded);

      if (!isExpanded) {
        answer.removeAttribute('hidden');
      } else {
        answer.setAttribute('hidden', '');
      }
    });
  });

  /* ========================================================================
     3. BOTONES DE COMPRA PREPARADOS PARA HOTMART
     Cuando el usuario inserte los enlaces reales en data-hotmart-url="https://...",
     el botón redirigirá automáticamente a Hotmart. Mientras esté vacío, muestra
     un aviso claro sin simular compras ni usar enlaces falsos.
     ======================================================================== */
  const checkoutButtons = document.querySelectorAll('[data-hotmart-checkout]');

  checkoutButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      const configuredUrl = (button.getAttribute('data-hotmart-url') || '').trim();

      if (configuredUrl && configuredUrl.startsWith('http')) {
        window.location.href = configuredUrl;
        return;
      }

      event.preventDefault();
      const targetId = button.getAttribute('data-feedback-target');
      const feedbackEl = targetId ? document.getElementById(targetId) : null;

      if (feedbackEl) {
        feedbackEl.classList.add('is-visible');
      }
    });
  });
});
