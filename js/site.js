// Header menu. The CSS shows and hides both menus based on aria-expanded.
const initSiteMenu = () => {
    const header = document.querySelector('.site-header');

    if (!header) {
        return;
    }

    const menuToggle = header.querySelector('.menu-toggle');
    const submenuToggle = header.querySelector('.submenu-toggle');

    const isOpen = (button) => button.getAttribute('aria-expanded') === 'true';
    const setOpen = (button, open) => button.setAttribute('aria-expanded', String(open));
    const closeAll = () => {
        setOpen(submenuToggle, false);
        setOpen(menuToggle, false);
    };

    menuToggle.addEventListener('click', () => {
        const open = !isOpen(menuToggle);
        closeAll();
        setOpen(menuToggle, open);
    });

    submenuToggle.addEventListener('click', () => {
        setOpen(submenuToggle, !isOpen(submenuToggle));
    });

    // Escape closes the innermost open menu and returns focus to its button
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') {
            return;
        }

        const openToggle = [submenuToggle, menuToggle].find(isOpen);

        if (openToggle) {
            setOpen(openToggle, false);
            openToggle.focus();
        }
    });

    document.addEventListener('click', (e) => {
        if (!header.contains(e.target)) {
            closeAll();
        }
    });

    // A link to the page that is already open (menu, logo) just closes the menu instead of
    // reloading. Links with a #hash (the skip link) and Ctrl/Shift/middle clicks still work.
    const pagePath = (path) => path.replace(/\/index\.html$/, '/');

    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');

        if (!link || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
            return;
        }

        const url = new URL(link.href);
        const isCurrentPage = url.origin === location.origin
            && pagePath(url.pathname) === pagePath(location.pathname)
            && url.search === location.search
            && url.hash === '';

        if (isCurrentPage) {
            e.preventDefault();
            closeAll();
        }
    });

    header.addEventListener('focusout', (e) => {
        if (e.relatedTarget && !header.contains(e.relatedTarget)) {
            closeAll();
        }
    });
};

initSiteMenu();

// Homepage background video: it has no autoplay attribute and preload="none", so nothing but
// the poster loads until this starts it. It plays only on wide screens without reduced motion,
// and pauses again if that changes (window resized, setting switched).
const initHeroVideo = () => {
    const video = document.querySelector('.hero-video');

    if (!video) {
        return;
    }

    const canPlay = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    const update = () => {
        if (canPlay.matches) {
            video.play().catch(() => {});
        } else {
            video.pause();
        }
    };

    update();
    canPlay.addEventListener('change', update);
};

initHeroVideo();

// Project videos (preload="none"): until the video has loaded anything, browser ignores a click on
// the picture and only its play button works. After the browser has handled the click, a video that is
// still paused and still unloaded is started here. A click on the play button already started it,
// so this never undoes it. Once loaded, the browser's own click-to-play/pause takes over.
const initProjectVideos = () => {
    document.querySelectorAll('.project-video video').forEach((video) => {
        video.addEventListener('click', () => {
            if (video.readyState !== HTMLMediaElement.HAVE_NOTHING || !video.paused) {
                return;
            }

            setTimeout(() => {
                if (video.paused && video.readyState === HTMLMediaElement.HAVE_NOTHING) {
                    video.play().catch(() => {});
                }
            }, 0);
        });
    });
};

initProjectVideos();

