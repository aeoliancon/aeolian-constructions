// Project photos (<ul class="gallery">), on the project pages.
// - From 900px the CSS shows the photos as a grid.
// - Below 900px the CSS turns the same list into a swipeable carousel, one photo at a time;
//   initCarousels adds its arrows and dots (hidden by the CSS from 900px).
// - On both, a click or tap on a photo opens it full screen in the lightbox.
// Each .gallery-link points at the largest photo, so without JavaScript a click simply opens it,
// and the mobile carousel can still be swiped.
(() => {
    'use strict';

    const galleries = document.querySelectorAll('.gallery');

    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const icon = (path) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

    // ---------- Mobile carousel ----------

    const initCarousel = (gallery) => {
        const items = gallery.children;

        if (items.length < 2) {
            return;
        }

        // The arrows sit on the photo, so they share a positioned frame with the list
        const frame = document.createElement('div');
        frame.className = 'gallery-frame';
        gallery.before(frame);
        frame.append(gallery);

        const dots = document.createElement('div');
        dots.className = 'gallery-dots';
        frame.after(dots);

        const current = () => (gallery.clientWidth ? Math.round(gallery.scrollLeft / gallery.clientWidth) : 0);

        // Past the last photo it wraps to the first, and the other way round, like the old carousel
        const goTo = (i) => {
            const target = (i + items.length) % items.length;
            gallery.scrollTo({ left: target * gallery.clientWidth, behavior: reducedMotion() ? 'auto' : 'smooth' });
        };

        const addArrow = (className, label, text, step) => {
            const arrow = document.createElement('button');
            arrow.type = 'button';
            arrow.className = className;
            arrow.setAttribute('aria-label', label);
            arrow.textContent = text;
            arrow.addEventListener('click', () => goTo(current() + step));
            frame.append(arrow);
        };

        addArrow('gallery-prev', 'Προηγούμενη φωτογραφία', '\u276E', -1);
        addArrow('gallery-next', 'Επόμενη φωτογραφία', '\u276F', 1);

        [...items].forEach((item, i) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'gallery-dot';
            dot.setAttribute('aria-label', `Φωτογραφία ${i + 1}`);
            dot.addEventListener('click', () => goTo(i));
            dots.append(dot);
        });

        const updateDots = () => {
            const active = current();

            [...dots.children].forEach((dot, i) => {
                if (i === active) {
                    dot.setAttribute('aria-current', 'true');
                } else {
                    dot.removeAttribute('aria-current');
                }
            });
        };

        let scheduled = null;

        gallery.addEventListener('scroll', () => {
            if (scheduled === null) {
                scheduled = window.requestAnimationFrame(() => {
                    scheduled = null;
                    updateDots();
                });
            }
        }, { passive: true });

        updateDots();
    };

    // ---------- Lightbox ----------

    const initLightbox = () => {
        const dialog = document.createElement('dialog');
        dialog.className = 'lightbox';
        dialog.setAttribute('aria-label', 'Προβολή φωτογραφίας');
        dialog.innerHTML = `
            <figure class="lightbox-stage"><img class="lightbox-image" alt="" draggable="false"></figure>
            <p class="lightbox-count" aria-live="polite"></p>
            <button type="button" class="lightbox-close" aria-label="Κλείσιμο">${icon('M6 6l12 12M18 6 6 18')}</button>
            <button type="button" class="lightbox-prev" aria-label="Προηγούμενη φωτογραφία">${icon('m15 5-7 7 7 7')}</button>
            <button type="button" class="lightbox-next" aria-label="Επόμενη φωτογραφία">${icon('m9 5 7 7-7 7')}</button>`;
        document.body.append(dialog);

        const image = dialog.querySelector('.lightbox-image');
        const count = dialog.querySelector('.lightbox-count');
        const closeButton = dialog.querySelector('.lightbox-close');
        const prevButton = dialog.querySelector('.lightbox-prev');
        const nextButton = dialog.querySelector('.lightbox-next');

        let links = [];
        let index = 0;

        const show = (i) => {
            index = (i + links.length) % links.length;
            const link = links[index];
            const thumb = link.querySelector('img');

            // The thumbnail's srcset already lists every size; at full screen the browser picks the largest it needs
            image.removeAttribute('src');
            image.width = Number(thumb.getAttribute('width'));
            image.height = Number(thumb.getAttribute('height'));
            image.sizes = '100vw';
            image.srcset = thumb.srcset;
            image.src = link.href;
            image.alt = thumb.alt;
            count.textContent = `${index + 1} / ${links.length}`;
        };

        galleries.forEach((gallery) => {
            const galleryLinks = [...gallery.querySelectorAll('.gallery-link')];

            galleryLinks.forEach((link, i) => {
                link.addEventListener('click', (e) => {
                    // Ctrl/Shift/middle clicks still open the photo in a new tab or window
                    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
                        return;
                    }

                    e.preventDefault();
                    links = galleryLinks;
                    prevButton.hidden = nextButton.hidden = count.hidden = links.length < 2;
                    show(i);
                    dialog.showModal();
                });
            });
        });

        closeButton.addEventListener('click', () => dialog.close());
        prevButton.addEventListener('click', () => show(index - 1));
        nextButton.addEventListener('click', () => show(index + 1));

        // Focus goes back to the last photo shown; in the mobile carousel this also scrolls to it
        dialog.addEventListener('close', () => {
            image.removeAttribute('src');
            image.removeAttribute('srcset');

            if (links[index]) {
                links[index].focus();
            }
        });

        dialog.addEventListener('keydown', (e) => {
            if (links.length < 2) {
                return;
            }

            if (e.key === 'ArrowLeft') {
                show(index - 1);
            } else if (e.key === 'ArrowRight') {
                show(index + 1);
            }
        });

        // Swipe left or right to change photo. A swipe must not also count as a click on the background.
        let startX = null;
        let swiped = false;

        dialog.addEventListener('pointerdown', (e) => {
            startX = e.isPrimary ? e.clientX : null;
            swiped = false;
        });

        dialog.addEventListener('pointerup', (e) => {
            if (startX === null || links.length < 2) {
                return;
            }

            const distance = e.clientX - startX;
            startX = null;

            if (Math.abs(distance) > 50) {
                swiped = true;
                show(index + (distance < 0 ? 1 : -1));
            }
        });

        dialog.addEventListener('pointercancel', () => {
            startX = null;
        });

        // A click on the dark area around the photo closes the lightbox
        dialog.addEventListener('click', (e) => {
            if (swiped) {
                swiped = false;
                return;
            }

            if (e.target === dialog || e.target.classList.contains('lightbox-stage')) {
                dialog.close();
            }
        });
    };

    if (!galleries.length) {
        return;
    }

    galleries.forEach(initCarousel);

    if (typeof HTMLDialogElement === 'function') {
        initLightbox();
    }
})();
