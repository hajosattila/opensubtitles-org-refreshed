// ==UserScript==
// @name         OpenSubtitles.org Refreshed
// @namespace    https://www.opensubtitles.org/hu/
// @version      1.11.3
// @description  Klasszikus OpenSubtitles, egy kis ráncfelvarrással.
// @updateURL    https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js
// @downloadURL  https://raw.githubusercontent.com/hajosattila/opensubtitles-org-refreshed/main/opensubtitles.user.js
// @match        https://opensubtitles.org/*
// @match        https://www.opensubtitles.org/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @connect      v3.sg.media-imdb.com
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    const subtitlePath = /^\/(?:(\w{2,3})\/)?subtitles\/(\d+)(?:\/|$)/;
    const findBookmark = root =>
        root.querySelector('img[src*="/star_sm.gif"]')?.closest('span, a')?.querySelector('a') ??
        root.querySelector('a:has(img[src*="/star_sm.gif"])');

    if (subtitlePath.test(location.pathname)) {
        if (location.hash === '#os-kedvenc') {
            const bookmark = findBookmark(document);
            bookmark?.scrollIntoView({ block: 'center' });
            bookmark?.focus({ preventScroll: true });
        } else if (location.hash === '#os-uj-hozzaszolas') {
            const discussion = document.getElementById('discussion');
            discussion?.scrollIntoView({ block: 'start' });
            const newComment = [...(discussion?.querySelectorAll('a, button') ?? [])].find(action =>
                /\bAddComment\(\s*(?:''|"")\s*\)/.test(
                    (action.getAttribute('onclick') ?? '') + (action.getAttribute('href') ?? '')
                )
            );
            newComment?.click();
        }
    }

    const workflow = /^\/hu\/(upload|request)(?:\/|$)/i.exec(location.pathname)?.[1]?.toLowerCase();
    const workflowPage = workflow ? document.querySelector('.content') : null;
    const table = workflow ? null : document.querySelector('table#search_results');
    const filmPage = Boolean(table && /\/(?:idmovie|idmovieimdb)-\d+(?:\/|$)/i.test(location.pathname));
    const searchPage = /^\/(?:[a-z]{2,3}\/)?search(?:\/|$)/i.test(location.pathname)
        ? document.querySelector('.content:has(#searchform)') : null;
    const home = !table && /^\/(?:[a-z]{2,3}(?:\/search(?:\/subs)?)?\/?|search\/?)?$/i.test(location.pathname)
        ? document.querySelector('.content:has(#searchform)') : null;
    if ((!table && !home && !searchPage && !workflowPage) || table?.classList.contains('os-list') ||
        workflowPage?.classList.contains('os-workflow') ||
        home?.classList.contains('os-home') || (!table && searchPage?.classList.contains('os-header-centered'))) return;

    const make = (tag, cls = '', text = '') => {
        const node = document.createElement(tag);
        node.className = cls;
        node.textContent = text;
        return node;
    };
    const clean = text => (text ?? '').replace(/\s+/g, ' ').trim();
    const textOf = node => clean(node?.textContent);
    const link = (href, text, cls = '') => {
        const a = make('a', cls, text);
        a.href = href;
        return a;
    };
    const field = (parent, label, value, before = null) => {
        if (!value) return;
        const span = make('span', 'os-field');
        span.append(make('strong', '', label + ':'), ' ', value);
        parent.insertBefore(span, before);
        return span;
    };

    const imdbCache = new Map();
    function imdbSuggestions(query) {
        if (!query || typeof GM_xmlhttpRequest !== 'function') return Promise.resolve([]);
        const key = query.toLowerCase();
        if (!imdbCache.has(key)) {
            imdbCache.set(key, new Promise(resolve => {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: 'https://v3.sg.media-imdb.com/suggestion/t/' + encodeURIComponent(key) + '.json',
                    anonymous: true,
                    timeout: 7000,
                    onload: response => {
                        try {
                            const matches = response.status === 200 && JSON.parse(response.responseText).d;
                            resolve(Array.isArray(matches) ? matches : []);
                        } catch {
                            resolve([]);
                        }
                    },
                    onerror: () => resolve([]),
                    ontimeout: () => resolve([]),
                    onabort: () => resolve([])
                });
            }).catch(() => []));
        }
        return imdbCache.get(key);
    }

    function posterUrl(entry) {
        const url = entry?.i?.imageUrl;
        if (typeof url !== 'string' || !url.startsWith('https://m.media-amazon.com/')) return '';
        return url.replace(/\._V1_\.jpg$/i, '._V1_UX248_.jpg');
    }

    const comparable = title => clean(title?.normalize('NFKC').replace(/[’‘]/g, "'")).toLowerCase();
    const isEpisode = item => item?.qid === 'tvEpisode' || item?.q?.toLowerCase() === 'tv episode';

    async function seriesPoster(series, year, imdbId) {
        let matches = (await imdbSuggestions(series)).filter(item => {
            if (!/^tv(?:Series|MiniSeries)$/i.test(item.qid ?? '') ||
                comparable(item.l) !== comparable(series) || !posterUrl(item)) return false;
            const years = item.yr?.match(/\d{4}/g)?.map(Number) ?? [];
            const first = years[0] ?? item.y;
            const last = years[1];
            return !year || ((!first || first <= year) && (!last || year <= last));
        });
        if (year && matches.length > 1) {
            const matchingRuns = matches.filter(item => item.yr);
            if (matchingRuns.length) matches = matchingRuns;
        }
        if (matches.length <= 1) return posterUrl(matches[0]);

        const episode = (await imdbSuggestions(imdbId)).find(item => item.id === imdbId);
        const cast = new Set((episode?.s ?? '').split(',').map(comparable).filter(Boolean));
        const ranked = matches.map(item => ({
            item,
            overlap: (item.s ?? '').split(',').map(comparable).filter(name => cast.has(name)).length
        })).sort((a, b) => b.overlap - a.overlap);
        return ranked[0].overlap > ranked[1].overlap ? posterUrl(ranked[0].item) : '';
    }

    async function loadPoster({ cover, imdbId, series, year, listRelease }) {
        if (!cover) return;
        let url;
        if (series) {
            url = await seriesPoster(series, year, imdbId);
        } else {
            const item = (await imdbSuggestions(imdbId)).find(entry => entry.id === imdbId);
            if (isEpisode(item)) {
                const prefix = listRelease.replace(/^\[S\d+E\d+\]\s*/i, '')
                    .match(/^(.+?)[. _-]+S\d+E\d+(?=[. _-]|$)/i)?.[1];
                const seriesName = prefix?.replace(/[._]+/g, ' ').replace(/\s+(?:19|20)\d{2}$/, '').trim();
                url = seriesName && await seriesPoster(seriesName, item.y || year, imdbId);
            } else {
                url = posterUrl(item);
            }
        }

        if (!url) {
            cover.remove();
            return;
        }
        const image = make('img');
        image.alt = '';
        image.decoding = 'async';
        image.addEventListener('load', () => cover.replaceChildren(image), { once: true });
        image.addEventListener('error', () => cover.remove(), { once: true });
        image.src = url;
    }

    const jobs = new WeakMap();
    const pending = [];
    let active = 0;
    const visible = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            visible.unobserve(target);
            pending.push(jobs.get(target));
        }
        while (active < 3 && pending.length) runJob();
    }, { rootMargin: '220px' });

    function runJob() {
        active++;
        const job = pending.shift();
        Promise.allSettled([requestDetails(job), loadPoster(job)]).finally(() => {
            active--;
            if (pending.length) runJob();
        });
    }

    function readReleaseInfo(info) {
        const nfo = info.querySelector('a[href*="/download/nfo/"]');
        const comment = info.querySelector('img[src*="/comment_sm.gif"]');
        if (comment) {
            const stop = [...info.querySelectorAll('a[href*="/download/nfo/"], img[src*="/fps.gif"], a[href*="/profile/"], hr')]
                .find(node => comment.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
            const range = document.createRange();
            range.setStartAfter(comment);
            if (stop) {
                range.setEndBefore(stop);
            } else {
                range.setEnd(info, info.childNodes.length);
            }
            const commentText = range.cloneContents();
            commentText.querySelectorAll('script, style').forEach(node => node.remove());
            commentText.querySelectorAll('br').forEach(node => node.replaceWith('\n'));
            commentText.querySelectorAll('li, p, div').forEach(node => {
                node.before('\n');
                node.after('\n');
            });
            const releaseTag = /\b(?:\d{3,4}[pi]|4k|uhd|web(?:[ .-]?(?:dl|rip))?|blu[ .-]?ray|(?:bd|br|dvd|hd)rip|hdtv|dvd|remux|x26[45]|hevc|amzn|dsnp|hmax|atvp|hulu)\b/i;
            const lines = commentText.textContent.split(/[\r\n]+/)
                .map(line => clean(line).replace(/^(?:[•*-]\s+|releases?\s*:\s*)/i, ''))
                .filter(Boolean);
            const versions = [...new Set(lines.filter(line => releaseTag.test(line.replace(/_/g, ' '))))];
            const notes = lines.filter(line => !versions.includes(line)).join('\n');
            return { releases: versions.join(', ') || textOf(nfo), notes };
        }
        return { releases: textOf(nfo), notes: '' };
    }

    function requestDetails(job) {
        if (!job.detailsRequest) {
            job.panel.replaceChildren(make('p', 'os-panel-status', 'Részletek betöltése…'));
            job.detailsRequest = loadFileDetails(job).catch(() => {
                job.panel.replaceChildren(make('p', 'os-panel-status',
                    'Az adatlap nem tölthető be. Újranyitással újrapróbálható.'));
                job.detailsRequest = null;
            });
        }
        return job.detailsRequest;
    }

    function panelLink(url, label) {
        const action = link(url, label, 'os-panel-button');
        action.target = '_blank';
        action.rel = 'noopener noreferrer';
        return action;
    }

    function appendPanelActions(job, filesSection, markup) {
        const { detail, panel } = job;
        const subtitle = new URL(detail);
        subtitle.pathname = subtitle.pathname.replace(/\/short-on\/?$/, '');
        const path = subtitle.pathname.match(subtitlePath);
        if (!path) return;

        const [, language, id] = path;
        const actions = make('div', 'os-panel-buttons');
        const tools = make('div', 'os-panel-buttons');
        const addLink = (container, url, label) => {
            if (url) container.append(panelLink(url, label));
        };
        const siteUrl = (anchor, allowDownloadHost = false) => {
            const href = anchor?.getAttribute('href');
            if (!href || href.startsWith('#')) return '';
            try {
                const url = new URL(href, detail);
                if (url.origin === detail.origin ||
                    (allowDownloadHost && url.origin === 'https://dl.opensubtitles.org')) return url.href;
            } catch {
                // Ignore unusable source links.
            }
            return '';
        };
        const originalThanks = markup.querySelector('#thank_you[rel]');
        const status = make('span', 'os-feedback-status');
        status.setAttribute('role', 'status');
        if (originalThanks?.getAttribute('rel') === id) {
            const thanks = make('button', 'os-panel-button os-panel-primary', 'Köszönöm');
            thanks.type = 'button';
            thanks.disabled = originalThanks.classList.contains('bt-dis');
            status.textContent = textOf(markup.querySelector('#thank_you_txt'));
            thanks.addEventListener('click', async () => {
                if (thanks.disabled) return;
                thanks.disabled = true;
                status.textContent = 'Küldés…';
                try {
                    const vote = new URL('/libs/vote.php', subtitle);
                    vote.search = new URLSearchParams({ s: id, t: 'vthx', ret: subtitle.pathname + subtitle.search });
                    const response = await fetch(vote, {
                        mode: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(6000)
                    });
                    if (!response.ok) throw new Error('Thanks unavailable');
                    const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
                    const count = textOf(xml.querySelector('thanks'));
                    if (!/^\d+$/.test(count)) throw new Error('Thanks not confirmed');
                    status.textContent = 'Köszönet elküldve · ' + count + ' köszönet érkezett';
                } catch {
                    thanks.disabled = false;
                    status.textContent = 'A köszönet küldését az oldal nem igazolta vissza.';
                }
            });
            actions.append(thanks);
        }

        const fileTools = make('div', 'os-panel-buttons os-panel-file-tools');
        addLink(fileTools, siteUrl(markup.querySelector('a[href*="/download/nfo/"]'), true), 'Release-infó (NFO)');
        const translate = 'https://www.opensubtitles.com/' + (language || 'en') +
            '/subtitles/legacy/' + id + '/ai-translation';
        addLink(fileTools, translate, 'AI-fordítás');
        if (fileTools.childElementCount) {
            if (!filesSection.childElementCount) filesSection.append(make('h3', '', 'Feliratfájlok'));
            filesSection.append(fileTools);
        }

        const discussion = markup.querySelector('#discussion');
        if (discussion || markup.querySelector('#comment_btn')) {
            const section = make('section', 'os-panel-discussion');
            const header = make('div', 'os-panel-discussion-header');
            const heading = make('h3', '', 'Hozzászólások');
            const preview = make('div', 'os-panel-comment-preview');
            const thread = { heading, preview, subtitle };
            header.append(heading);
            section.append(header);
            addCommentEditor(section, header, thread);
            section.append(preview);
            panel.append(section);
            const comments = readComments(discussion);
            if (comments.length) renderComments(thread, comments);
            else job.discussion = thread;
        }

        const bookmark = findBookmark(markup);
        if (bookmark) {
            const bookmarkPage = new URL(subtitle);
            bookmarkPage.hash = 'os-kedvenc';
            const label = /törl|eltávolít|unmark|remove/i.test(textOf(bookmark))
                ? 'Jelölés törlése' : 'Kedvencnek jelölés';
            addLink(tools, siteUrl(bookmark) || bookmarkPage.href, label);
        }
        addLink(tools, siteUrl(markup.querySelector('a[href*="/report/idsubtitle-"]')), 'Felirat módosítása');
        const upload = markup.querySelector('a[href*="/upload/"], a[href$="/upload"]') ??
            document.querySelector('.bar a[href$="/upload"]');
        addLink(tools, siteUrl(upload), 'Felirat feltöltése');
        const footer = make('div', 'os-panel-footer');
        if (actions.childElementCount) {
            actions.append(status);
            footer.append(actions);
        }
        if (tools.childElementCount) footer.append(tools);
        if (footer.childElementCount) panel.append(footer);
    }

    function readComments(discussion) {
        const comments = [];
        for (const body of discussion?.querySelectorAll('[id^="commenttext_"]') ?? []) {
            const id = body.id.match(/^commenttext_(\d+)$/)?.[1];
            if (!id) continue;
            const row = body.closest('.comment_reply') ?? body.parentElement;
            const author = textOf(discussion.querySelector('#commentuser_' + id));
            const date = row.querySelector('time, abbr.timeago');
            const timestamp = Date.parse(date?.getAttribute('datetime') || date?.title || '');
            const copy = body.cloneNode(true);
            copy.querySelectorAll('script, style').forEach(node => node.remove());
            copy.querySelectorAll('br').forEach(node => node.replaceWith(' '));
            const text = textOf(copy);
            if (text) comments.push({ id: Number(id), author, date: textOf(date), timestamp, text });
        }
        return comments.sort((a, b) => {
            if (Number.isFinite(a.timestamp) && Number.isFinite(b.timestamp)) {
                return b.timestamp - a.timestamp || b.id - a.id;
            }
            return b.id - a.id;
        });
    }

    function renderComments(thread, comments) {
        const { heading, preview, subtitle } = thread;
        heading.textContent = comments.length ? 'Hozzászólások (' + comments.length + ')' : 'Hozzászólások';
        preview.replaceChildren();
        if (!comments.length) return;

        const dateFormat = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short' });
        const list = make('ul', 'os-panel-comments');
        for (const { author, date, timestamp, text } of comments.slice(0, 2)) {
            const item = make('li');
            const when = Number.isFinite(timestamp) ? dateFormat.format(timestamp) : date;
            const details = make('p', 'os-panel-comment-meta');
            if (author) details.append(make('strong', '', author));
            if (when) details.append(author ? ' · ' + when : when);
            if (details.childNodes.length) item.append(details);
            const excerpt = text.length > 260 ? text.slice(0, 259).trimEnd() + '…' : text;
            item.append(make('p', 'os-panel-comment-text', excerpt));
            list.append(item);
        }
        const fullThread = new URL(subtitle);
        fullThread.hash = 'discussion';
        preview.append(list, panelLink(fullThread.href, 'Összes hozzászólás'));
    }

    async function readDiscussionPage(url) {
        const response = await fetch(url, {
            mode: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(6000)
        });
        if (!response.ok) throw new Error('Discussion unavailable');
        const markup = make('template');
        markup.innerHTML = await response.text();
        return { markup: markup.content, url: response.url || url };
    }

    function addCommentEditor(section, header, thread) {
        const open = make('button', 'os-panel-button', 'Új hozzászólás');
        open.type = 'button';
        open.setAttribute('aria-expanded', 'false');
        const editor = make('form', 'os-comment-editor');
        editor.hidden = true;
        const input = make('textarea', 'os-comment-input');
        input.rows = 3;
        input.required = true;
        input.setAttribute('aria-label', 'Hozzászólás szövege');
        const send = make('button', 'os-panel-button os-panel-primary', 'Küldés');
        send.type = 'submit';
        const cancel = make('button', 'os-panel-button', 'Mégse');
        cancel.type = 'button';
        const status = make('span', 'os-feedback-status');
        status.setAttribute('role', 'status');
        const buttons = make('div', 'os-panel-buttons');
        buttons.append(send, cancel, status);
        editor.append(input, buttons);
        header.append(open);
        section.append(editor);

        const showEditor = opening => {
            editor.hidden = !opening;
            open.setAttribute('aria-expanded', String(opening));
            if (opening) {
                input.focus({ preventScroll: true });
                editor.scrollIntoView({ block: 'nearest' });
            } else {
                open.focus({ preventScroll: true });
            }
        };
        open.addEventListener('click', () => {
            if (!send.disabled) showEditor(editor.hidden);
        });
        cancel.addEventListener('click', () => {
            input.value = '';
            status.replaceChildren();
            showEditor(false);
        });

        const showOriginal = message => {
            const page = new URL(thread.subtitle);
            page.hash = 'os-uj-hozzaszolas';
            status.replaceChildren(message + ' ', panelLink(page.href, 'Eredeti hozzászólás megnyitása'));
        };

        editor.addEventListener('submit', async event => {
            event.preventDefault();
            const message = input.value.trim();
            if (!message || send.disabled) return;
            send.disabled = true;
            cancel.disabled = true;
            input.readOnly = true;
            status.textContent = 'Küldés…';
            let attempted = false;
            try {
                await thread.request;
                const source = await readDiscussionPage(thread.subtitle);
                const nativeForm = source.markup.querySelector('form#commentform');
                const nativeInput = nativeForm?.querySelector('[name="UserComment"]');
                if (!nativeInput || nativeForm.method.toLowerCase() !== 'post') {
                    showOriginal('A küldéshez nyisd meg az OpenSubtitles eredeti szerkesztőjét.');
                    return;
                }
                const submitter = nativeForm.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
                const action = new URL(submitter?.getAttribute('formaction') ||
                    nativeForm.getAttribute('action') || source.url, source.url);
                if (action.origin !== location.origin) {
                    showOriginal('A küldés az eredeti szerkesztőben érhető el.');
                    return;
                }

                const existing = new Set(readComments(source.markup.querySelector('#discussion')).map(item => item.id));
                const data = submitter ? new FormData(nativeForm, submitter) : new FormData(nativeForm);
                data.set(nativeInput.name, message);
                if (data.has('idcomment')) data.set('idcomment', '');
                const encoding = submitter?.getAttribute('formenctype') || nativeForm.enctype;
                const body = encoding === 'multipart/form-data' ? data : new URLSearchParams(data);
                const isNew = item => !existing.has(item.id) && item.text === clean(message);
                let comments = [];
                attempted = true;
                try {
                    const response = await fetch(action, {
                        method: 'POST', mode: 'same-origin', body, signal: AbortSignal.timeout(8000)
                    });
                    if (response.ok) {
                        const markup = make('template');
                        markup.innerHTML = await response.text();
                        comments = readComments(markup.content.querySelector('#discussion'));
                    }
                } catch {
                    // A follow-up read can confirm a submission after a network error.
                }
                if (!comments.some(isNew)) {
                    const refreshed = await readDiscussionPage(thread.subtitle);
                    comments = readComments(refreshed.markup.querySelector('#discussion'));
                }
                if (!comments.some(isNew)) {
                    showOriginal('A küldést nem sikerült visszaigazolni.');
                    return;
                }
                renderComments(thread, comments);
                input.value = '';
                status.textContent = 'Hozzászólás elküldve.';
            } catch {
                showOriginal(attempted ? 'A küldést nem sikerült visszaigazolni.' : 'A szerkesztő nem tölthető be.');
            } finally {
                send.disabled = false;
                cancel.disabled = false;
                input.readOnly = false;
            }
        });
    }

    function requestDiscussion(job) {
        const thread = job.discussion;
        if (!thread) return;
        if (!thread.request) {
            thread.request = (async () => {
                try {
                    const { markup } = await readDiscussionPage(thread.subtitle);
                    const discussion = markup.querySelector('#discussion');
                    if (!discussion) throw new Error('Discussion missing');
                    renderComments(thread, readComments(discussion));
                } catch {
                    const fullThread = new URL(thread.subtitle);
                    fullThread.hash = 'discussion';
                    thread.preview.replaceChildren(panelLink(fullThread.href, 'Hozzászólások megnyitása'));
                    thread.request = null;
                }
            })();
        }
        return thread.request;
    }

    async function loadFileDetails(job) {
        const { detail, file, meta, release, format, panel } = job;
        if (detail.origin !== location.origin) throw new Error('Unsupported subtitle URL');
        const response = await fetch(detail, { mode: 'same-origin', signal: AbortSignal.timeout(6000) });
        if (!response.ok) throw new Error('Subtitle details unavailable');

        const markup = make('template');
        markup.innerHTML = await response.text();
        const form = markup.content.querySelector('#moviehash');
        if (!form) throw new Error('Subtitle file information missing');

        const { releases, notes } = readReleaseInfo(form.parentElement);
        if (releases) {
            release.replaceChildren();
            field(release, 'Releases', releases);
        }

        const files = [];
        for (const a of form.querySelectorAll('a[href*="/download/file/"]')) {
            const url = new URL(a.getAttribute('href'), detail);
            if (url.protocol !== 'https:' ||
                (url.origin !== location.origin && url.origin !== 'https://dl.opensubtitles.org')) continue;
            const label = textOf(a);
            const size = label.match(/\s*\(([\d.,\s]+)\s*(?:bájt|bytes?)\)$/i);
            const name = size ? label.slice(0, size.index).trim() : label;
            job.setEpisodeTitle?.(name);
            const bytes = size ? Number(size[1].replace(/\D/g, '')) : 0;
            const displaySize = bytes > 0
                ? (bytes / 1024).toLocaleString('hu-HU', { maximumFractionDigits: 1 }) + ' KiB'
                : '';
            files.push({ url: url.href, name: name || 'Felirat letöltése', displaySize });
        }

        if (files.length === 1) {
            const { name, displaySize } = files[0];
            field(file, 'Fájlnév', name);
            field(meta, 'Méret', displaySize, format);
        }

        const filesSection = make('section', 'os-panel-downloads');
        panel.replaceChildren(filesSection);
        if (files.length) {
            const list = make('ul', 'os-panel-files');
            for (const { url, name, displaySize } of files) {
                const item = make('li');
                item.append(link(url, name, 'os-panel-button'));
                if (displaySize) item.append(make('small', '', displaySize));
                list.append(item);
            }
            filesSection.append(make('h3', '', 'Letölthető fájlok'), list);
        }
        if (notes) {
            const section = make('section', 'os-panel-note-section');
            section.append(make('h3', '', 'Feltöltői megjegyzés'), make('p', 'os-panel-note', notes));
            panel.append(section);
        }
        appendPanelActions(job, filesSection, markup.content);
        if (!filesSection.childElementCount) filesSection.remove();
        if (!panel.childElementCount) {
            panel.append(make('p', 'os-panel-status', 'Ehhez a felirathoz nincs további adat.'));
        }
    }

    function releaseName(main) {
        const copy = main.cloneNode(true);
        copy.querySelectorAll('strong, .a_1, .a_2, img, input, button').forEach(node => node.remove());
        copy.querySelectorAll('span[title]').forEach(node => node.replaceWith(node.title));
        copy.querySelectorAll('br').forEach(node => node.replaceWith(' '));
        return textOf(copy);
    }

    const rows = [...(table?.rows ?? [])];
    const filmTitles = new Set(filmPage ? rows.map(row =>
        textOf(row.querySelector('td[id^="main"] strong a[href*="/subtitles/"]'))
    ).filter(Boolean) : []);
    const sharedFilmTitle = filmTitles.size === 1 ? [...filmTitles][0] : '';
    const head = rows.find(row => row.querySelector(':scope > th img[src*="rating_sub.gif"], :scope > th img[src*="comment_sm.gif"]'));
    const imdbIcon = head?.querySelector('img[src*="imdb_small.gif"]');
    const waste = [...(head?.cells ?? [])].filter(cell =>
        cell.querySelector('img[src*="rating_sub.gif"], img[src*="comment_sm.gif"]')
    ).map(cell => cell.cellIndex);

    function addCard(row) {
        const main = row.querySelector(':scope > td[id^="main"]');
        const title = main?.querySelector('strong a[href*="/subtitles/"]');
        const download = row.querySelector('a[href*="/subtitleserve/"], a[href*="/download/sub/"]');
        if (!title || !download || !textOf(title)) return false;

        const cell = row.insertCell();
        cell.colSpan = [...row.cells].slice(0, -1).reduce((sum, item) => sum + item.colSpan, 0);
        cell.className = 'os-cell';
        row.classList.add('os-row');

        const shown = textOf(title).replace(/\s*\(\)$/, '');
        const shortened = shown.match(/^(.*?)\s*(?:\.{3}|…)(\s+\(\d{4}\))?$/);
        const tooltip = clean(title.title).replace(/^[^-]+ - /, '');
        const name = shortened && tooltip.startsWith(shortened[1]) ? tooltip + (shortened[2] ?? '') : shown;
        const card = make('div', 'os-card');
        const cover = filmPage ? null : make('div', 'os-cover');
        const body = make('div', 'os-body');
        const top = make('div', 'os-line os-card-heading');
        const listRelease = releaseName(main);
        const lang = row.querySelector('a:has(.flag), a:has(img[src*="/flags/"])');
        if (lang) {
            const flag = link(lang.href, '', 'os-flag');
            flag.title = lang.title || lang.querySelector('img')?.alt || 'Felirat nyelve';
            flag.setAttribute('aria-label', flag.title);
            flag.append(lang.querySelector('.flag, img').cloneNode(true));
            top.append(flag);
        }
        const releaseIsTitle = Boolean(sharedFilmTitle && listRelease);
        const rowTitle = link(download.href, releaseIsTitle ? listRelease : name, 'os-title');
        const titleGroup = make('span', 'os-title-group');
        titleGroup.append(rowTitle);
        const seriesTitle = !releaseIsTitle && name.match(/^([„“"][^"”]+["”])(?=\s+\S)/);
        const setEpisodeTitle = seriesTitle && (source => {
            const episode = source.match(/(?:^|[^a-z0-9])S(\d{1,2})E(\d{1,3})(?:E\d{1,3})*(?![a-z0-9])/i);
            if (!episode || titleGroup.childElementCount > 1 || /\bS\d{1,2}E\d{1,3}\b/i.test(name)) return;
            const code = 'S' + episode[1].padStart(2, '0') + 'E' + episode[2].padStart(2, '0');
            titleGroup.append(' ', make('span', 'os-episode-code', '- ' + code));
        });
        if (setEpisodeTitle) setEpisodeTitle(listRelease);
        top.append(titleGroup);
        const actions = make('div', 'os-line os-actions');
        for (const check of row.querySelectorAll('input[type="checkbox"]')) actions.append(check);
        const date = row.querySelector('time');
        const dateOnly = date?.dateTime?.slice(0, 10);
        const dateText = dateOnly || textOf(date).replace(/\s+\d{1,2}:\d{2}(?::\d{2})?$/, '');
        if (dateText) {
            const timestamp = make('time', 'os-card-date', dateText);
            if (dateOnly) timestamp.dateTime = dateOnly;
            timestamp.setAttribute('aria-label', 'Feltöltés dátuma: ' + dateText);
            actions.append(timestamp);
        }
        const downloadLink = link(download.href, 'Letöltés');
        downloadLink.title = textOf(download);
        actions.append(downloadLink);
        top.append(actions);

        const release = make('div', 'os-release');
        field(release, 'Releases', listRelease);
        if (releaseIsTitle) release.classList.add('os-film-releases');
        const file = make('div', 'os-subtitle-filename');
        const meta = make('div', 'os-line');
        field(meta, 'FPS', textOf(date?.closest('td')?.querySelector('.p')));
        const format = field(meta, 'Formátum', textOf(download.closest('td').querySelector('.p')));

        const footer = make('div', 'os-line os-footer');
        const imdb = row.querySelector('a[href*="imdb.com/title/"]');
        const imdbId = imdb?.href.match(/imdb\.com\/title\/(tt\d+)/i)?.[1];
        if (imdbId && !filmPage) {
            const button = link('https://www.imdb.com/title/' + imdbId + '/', 'IMDb ' + textOf(imdb), 'os-imdb');
            button.target = '_blank';
            button.rel = 'noopener noreferrer';
            if (imdbIcon) {
                const icon = imdbIcon.cloneNode(false);
                icon.alt = '';
                button.prepend(icon);
            }
            footer.append(button);
        }

        const panel = make('section', 'os-detail-panel');
        const panelContent = make('div', 'os-detail-content');
        panel.append(panelContent);
        panel.id = 'os-details-' + main.id;
        panel.hidden = true;
        panel.setAttribute('aria-label', 'A felirat részletei');
        const id = row.id.match(/^name(\d+)$/)?.[1];
        if (id) document.getElementById('ihtr' + id)?.classList.add('os-off');
        row.removeAttribute('onclick');
        row.classList.add('os-expandable');
        row.tabIndex = 0;
        row.setAttribute('aria-controls', panel.id);
        row.setAttribute('aria-expanded', 'false');

        body.append(top, file, meta, release, footer);
        if (cover) card.append(cover);
        card.append(body);
        cell.append(card, panel);

        const detail = new URL(title.href);
        detail.pathname = detail.pathname.replace(/\/$/, '') + '/short-on';
        detail.hash = '';
        const series = (tooltip || shown).match(/^[„“"]([^"”]+)["”]\s+(?!\(\d{4}\)$)\S/)?.[1];
        const year = Number(shown.match(/\((\d{4})\)$/)?.[1]);
        const job = { detail, cover, file, meta, release, format, panel: panelContent, imdbId, series, year, listRelease,
            setEpisodeTitle: setEpisodeTitle || undefined };
        jobs.set(card, job);

        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const reveal = () => panel.scrollIntoView({
            behavior: reducedMotion.matches ? 'instant' : 'smooth',
            block: 'nearest'
        });
        const fullHeight = () => panelContent.offsetHeight + parseFloat(getComputedStyle(panelContent).marginTop);
        let slide;
        let panelChange = 0;

        const slidePanel = (from, to, opening) => {
            slide?.cancel();
            slide = null;
            const finish = () => {
                panel.hidden = !opening;
                slide?.cancel();
                slide = null;
                if (opening) reveal();
            };
            const distance = Math.abs(to - from);
            if (reducedMotion.matches || distance < 1) {
                finish();
                return;
            }

            const duration = opening
                ? Math.min(750, Math.max(330, distance * 2.5))
                : Math.min(220, Math.max(110, distance * 0.5));
            const animation = panel.animate(
                [{ height: from + 'px' }, { height: to + 'px' }],
                { duration, easing: opening ? 'linear' : 'ease-out', fill: 'both' }
            );
            slide = animation;
            animation.onfinish = () => {
                if (slide === animation) finish();
            };
        };

        const toggle = () => {
            const opening = row.getAttribute('aria-expanded') !== 'true';
            const change = ++panelChange;
            const currentHeight = panel.offsetHeight;
            row.setAttribute('aria-expanded', String(opening));
            panel.inert = !opening;
            if (!opening) {
                slidePanel(currentHeight, 0, false);
                return;
            }

            panel.hidden = false;
            const details = requestDetails(job);
            let targetHeight = fullHeight();
            slidePanel(currentHeight, targetHeight, true);
            const fitPanel = () => {
                if (change !== panelChange) return;
                const loadedHeight = fullHeight();
                if (loadedHeight === targetHeight) return;
                targetHeight = loadedHeight;
                const { top, bottom } = panel.getBoundingClientRect();
                if (slide) slidePanel(panel.offsetHeight, loadedHeight, true);
                else if (top < window.innerHeight && bottom > 0) reveal();
            };
            details.then(() => {
                if (change !== panelChange) return;
                fitPanel();
                requestDiscussion(job)?.then(fitPanel);
            });
        };
        row.addEventListener('click', event => {
            if (event.target.closest('a, button, input, select, label, .os-cover, .os-detail-panel')) return;
            const selection = window.getSelection();
            if (selection && !selection.isCollapsed && card.contains(selection.anchorNode)) return;
            toggle();
        });
        row.addEventListener('keydown', event => {
            if (event.target !== row || (event.key !== 'Enter' && event.key !== ' ')) return;
            event.preventDefault();
            if (!event.repeat) toggle();
        });
        visible.observe(card);
        return true;
    }

    function styleFilmPage(page) {
        if (!page) return;
        page.classList.add('os-film-page');
        page.querySelector('.msg.hint:has([onclick*="opensearch"])')?.classList.add('os-off');
        page.querySelector('#top_msg.msg.star:has(a[href$="/player"])')?.classList.add('os-off');
        const native = page.querySelector('.msg[itemtype$="/Movie"], .msg:has(h1):has(fieldset)');
        const nativeHeading = textOf(native?.querySelector('h1')).replace(/\s+(?:felirat\b|subtitles\b).*$/i, '');
        const title = sharedFilmTitle || nativeHeading;
        if (title) {
            const summary = make('section', 'os-film-summary');
            const metadata = make('div', 'os-film-summary-body');
            const cover = make('div', 'os-cover os-film-summary-cover');
            const imdbSource = native?.querySelector('a[href*="imdb.com/title/"]') ??
                table.querySelector('a[href*="imdb.com/title/"]');
            const imdbId = imdbSource?.href.match(/imdb\.com\/title\/(tt\d+)/i)?.[1];
            const poster = native?.querySelector('img[itemprop="image"]');
            if (poster) {
                const image = make('img');
                image.alt = '';
                image.src = poster.src.replace(/^http:\/\//i, 'https://');
                image.addEventListener('error', () => loadPoster({ cover, imdbId, listRelease: '' }), { once: true });
                cover.append(image);
            } else {
                loadPoster({ cover, imdbId, listRelease: '' });
            }
            metadata.append(make('h1', '', title));
            const actions = make('div', 'os-film-summary-actions');
            if (imdbId) {
                const rating = textOf(native?.querySelector('[itemprop="ratingValue"]')) ||
                    textOf(native?.querySelector('fieldset')).match(/IMDb\s*:\s*([\d.,]+)/i)?.[1] ||
                    textOf(table.querySelector('a[href*="imdb.com/title/"]'));
                const imdb = link('https://www.imdb.com/title/' + imdbId + '/', rating ? 'IMDb ' + rating : 'IMDb');
                imdb.target = '_blank';
                imdb.rel = 'noopener noreferrer';
                actions.append(imdb);
            }
            const upload = native?.querySelector('a[href*="/upload/"]');
            if (upload) actions.append(link(upload.href, 'Felirat feltöltése'));
            if (actions.childElementCount) metadata.append(actions);
            const info = native?.querySelector('fieldset');
            const synopsis = textOf(info?.querySelector('[itemprop="description"], p'));
            const credits = [...(info?.querySelectorAll('[itemprop="director"], [itemprop="creator"], [itemprop="actor"]') ?? [])]
                .map(item => textOf(item).replace(/::+/g, ':')).filter(Boolean);
            if (synopsis || credits.length) {
                const details = make('details', 'os-film-summary-details');
                details.append(make('summary', '', 'Filmismertető'));
                if (synopsis) details.append(make('p', '', synopsis));
                for (const credit of credits) details.append(make('p', '', credit));
                metadata.append(details);
            }
            summary.append(cover, metadata);
            if (native) {
                native.classList.add('os-off');
                native.after(summary);
            } else {
                (table.closest('form') || table).before(summary);
            }
        }
        (table.closest('form') || table).before(make('h2', 'os-film-results-heading', 'Feliratok'));
    }

    function alignSuggestions(input) {
        let menu;
        let frame = 0;
        const position = () => {
            frame = 0;
            if (document.activeElement === input) {
                const owned = input.getAttribute('aria-controls') || input.getAttribute('aria-owns');
                const candidate = (owned && document.getElementById(owned)) ||
                    document.querySelector('ul.ui-autocomplete:has(> li.s .thumb):has(.count)');
                if (candidate?.matches('ul.ui-autocomplete')) {
                    if (menu && menu !== candidate) menu.classList.remove('os-suggestions');
                    menu = candidate;
                    menu.classList.add('os-suggestions');
                }
            }
            if (!menu?.isConnected || !menu.getClientRects().length) return;
            const box = input.getBoundingClientRect();
            const viewportWidth = document.documentElement.clientWidth;
            const viewportHeight = window.innerHeight;
            const width = Math.min(Math.max(440, box.width), viewportWidth - 16);
            const left = Math.max(8, Math.min(box.left, viewportWidth - width - 8));
            const below = viewportHeight - box.bottom - 12;
            const above = box.top - 12;
            const openAbove = below < 180 && above > below;
            const space = Math.max(0, Math.min(380, openAbove ? above : below));
            menu.style.setProperty('--os-suggest-left', left + 'px');
            menu.style.setProperty('--os-suggest-width', width + 'px');
            menu.style.setProperty('--os-suggest-height', space + 'px');
            menu.style.setProperty('--os-suggest-top', openAbove ? 'auto' : box.bottom + 5 + 'px');
            menu.style.setProperty('--os-suggest-bottom', openAbove ? viewportHeight - box.top + 5 + 'px' : 'auto');
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(position);
        };
        const observer = new MutationObserver(records => {
            if (document.activeElement !== input) return;
            if (records.some(({ target, addedNodes }) =>
                target instanceof Element && target.closest('ul.ui-autocomplete') ||
                Array.from(addedNodes).some(node => node instanceof Element && node.matches('ul.ui-autocomplete'))
            )) schedule();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        input.addEventListener('focus', schedule);
        window.addEventListener('resize', schedule);
        window.addEventListener('scroll', schedule, { passive: true });
        schedule();
    }

    function styleSearchFilters(panel) {
        const groups = [...panel.querySelectorAll(':scope > fieldset:has(> table)')];
        if (!groups.length) return;
        const layout = make('div', 'os-filter-groups');
        panel.classList.add('os-advanced-panel');
        groups[0].before(layout);

        const control = 'input:not([type="hidden"]), select';
        for (const group of groups) {
            const table = group.querySelector(':scope > table');
            const fields = make('div', 'os-filter-fields');
            for (const row of table.rows) {
                const cells = [...row.cells];
                for (let index = 0; index < cells.length; index++) {
                    const cell = cells[index];
                    const caption = textOf(cell);
                    const next = cells[index + 1];
                    if (caption && !cell.children.length && next?.querySelector(control)) {
                        const inputs = [...next.querySelectorAll(control)];
                        const field = make(inputs.length === 1 ? 'label' : 'div', 'os-filter-field');
                        if (inputs[0].type === 'checkbox') field.classList.add('os-filter-check');
                        const label = caption.replace(/:$/, '');
                        const values = make('span', 'os-filter-values');
                        values.append(...next.childNodes);
                        if (inputs.length > 1) {
                            const sign = inputs.find(input => input.matches('select[name$="Sign"]'));
                            for (const input of inputs) {
                                const symbols = input === sign ? [...sign.options].map(option => option.text).join(' / ') : '';
                                input.setAttribute('aria-label', symbols ? `${label} (${symbols})` : label);
                            }
                        }
                        field.append(make('span', '', label), values);
                        fields.append(field);
                        index++;
                        continue;
                    }

                    const icons = [...cell.querySelectorAll(':scope > img[alt]')];
                    if (icons.length && icons.every(icon => icon.nextElementSibling?.matches('input[type="checkbox"]'))) {
                        const checks = make('div', 'os-filter-flags');
                        for (const icon of icons) {
                            const label = make('label', 'os-filter-check');
                            label.append(icon.nextElementSibling, make('span', '', icon.alt));
                            checks.append(label);
                            icon.remove();
                        }
                        fields.append(checks);
                    }
                    if (cell.children.length || textOf(cell)) {
                        const extra = make('div', 'os-filter-extra');
                        const multi = cell.querySelector('a[href$="/multisearch"]');
                        if (multi && textOf(multi) === 'Összetett keresés') multi.textContent = 'Keresés külön oldalon';
                        extra.append(...cell.childNodes);
                        fields.append(extra);
                    }
                }
            }
            table.replaceWith(fields);
            layout.append(group);
        }
    }

    function watchSearchPanel(toggle, panel) {
        toggle.setAttribute('aria-controls', panel.id);
        const sync = () => toggle.setAttribute('aria-expanded', String(getComputedStyle(panel).display !== 'none'));
        sync();
        new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['style'] });
    }

    function centerHeader(page) {
        if (!page || page.classList.contains('os-header-centered')) return;
        const form = page?.querySelector('#search_field #searchform');
        const submit = form?.querySelector('#search_submit');
        if (!submit && !page.classList.contains('os-workflow')) return;

        const logo = page.querySelector('.header > .logo');
        const count = page.querySelector('.bar .slogan');
        if (logo && count) {
            logo.append(make('span', 'os-header-count', textOf(count)));
            count.remove();
        }
        page.classList.add('os-header-centered');
        if (!submit) return;
        const row = submit.parentElement;

        function moveToSearchRow(node, className) {
            const oldParent = node.parentElement;
            const holder = make('span', className);
            holder.append(node);
            row.append(holder);
            if (!oldParent.children.length && !oldParent.textContent.trim()) oldParent.remove();
        }

        const advanced = page.querySelector('a[href*="toggleLayer(\'advanced_search\')"]');
        const panel = form.querySelector('#advanced_search');
        if (advanced && panel) {
            moveToSearchRow(advanced, 'os-search-advanced');
            styleSearchFilters(panel);
            watchSearchPanel(advanced, panel);
            const more = panel.querySelector('a[href*="toggleLayer(\'very_advanced_search\')"]');
            const extraPanel = form.querySelector('#very_advanced_search');
            if (more && extraPanel) {
                styleSearchFilters(extraPanel);
                if (textOf(more) === 'Nagyon összetett keresés') {
                    more.textContent = 'További szűrők';
                    const legend = extraPanel.querySelector('legend');
                    if (legend) legend.textContent = 'Feltöltő és azonosítók';
                }
                more.classList.add('os-filter-more');
                watchSearchPanel(more, extraPanel);
            }
        }

        const indicator = page.querySelector('#indicator1');
        if (indicator && !row.contains(indicator)) moveToSearchRow(indicator, 'os-search-indicator');

        row.classList.add('os-search-row');
        const input = form.querySelector('#search_text');
        if (input) alignSuggestions(input);
    }

    function styleWorkflowFields(form, fields) {
        if (!fields) return;
        fields.classList.add('os-workflow-fields');
        const controls = fields.querySelectorAll('input:not([type="hidden"], [type="submit"], [type="reset"], [type="button"]), select, textarea');
        for (const [index, control] of [...controls].entries()) {
            if (control.getAttribute('placeholder') === 'You can type moviename') {
                control.setAttribute('placeholder', 'Film címe vagy IMDb-azonosító');
            }
            const cell = control.closest('td');
            const label = cell?.previousElementSibling;
            if (!label || control.labels?.length || control.hasAttribute('aria-label') ||
                control.hasAttribute('aria-labelledby')) continue;
            if (!label.id) label.id = `os-workflow-label-${index}`;
            control.setAttribute('aria-labelledby', label.id);
        }
        form.classList.add('os-workflow-form');
    }

    function styleUpload(page) {
        const form = page.querySelector('form#upload');
        const input = form?.querySelector('input[type="file"]');
        const fields = input?.closest('table');
        if (!fields) return false;

        const panel = form.parentElement;
        panel.classList.add('os-upload-panel');
        const heading = panel.querySelector(':scope > h1');
        const hint = panel.querySelector(':scope > .hint');
        if (heading && hint && (heading.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING)) {
            const intro = [];
            for (let node = heading.nextSibling; node !== hint; node = node.nextSibling) intro.push(node);
            if (intro.some(node => node instanceof Element && node.matches('a.groovybutton')) &&
                intro.every(node => !(node instanceof Element) || node.matches('br, a, b, strong, span'))) {
                for (const node of intro) node.remove();
            }
        }
        const movie = form.querySelector('input[name="IDMovieImdb"]');
        for (const node of movie?.parentElement.childNodes ?? []) {
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() === '-') node.textContent = '';
        }
        const release = form.querySelector('input[name="MovieReleaseName"]')?.closest('tr');
        const fileRows = [...fields.rows].filter(row => row.querySelector('input[type="file"]') ||
            row.id === 'single_upload');
        const fileHeading = fileRows[0]?.previousElementSibling;
        const fps = form.querySelector('select[name="MovieFPS"]')?.closest('tr');
        const translator = form.querySelector('input[name="SubTranslator"]')?.closest('tr');
        if (release && fps && fileHeading?.querySelector('h3')) {
            const group = [fileHeading, ...fileRows, release, fps];
            if (translator) group.push(translator);
            movie?.closest('tr')?.after(...group);
        }

        const multiLabel = fields.querySelector('#multiple_upload > td:first-child');
        if (multiLabel) multiLabel.textContent = 'Fájlok kiválasztása';
        const multiInput = form.querySelector('input[type="file"][multiple]');
        if (multiInput) {
            const names = make('output', 'os-upload-file-names');
            multiInput.after(names);
            const showNames = () => {
                names.textContent = [...multiInput.files].map(file => file.name).join('\n');
            };
            multiInput.addEventListener('change', showNames);
            form.addEventListener('reset', () => requestAnimationFrame(showNames));
            showNames();
        }
        const options = [...fields.querySelectorAll('input:is([name="HearingImpaired"], [name="HighDefinition"], [name="ForeignPartsOnly"])')]
            .map(control => control.closest('tr'));
        const machine = fields.querySelector('#auto_translated, input[name="AutoTranslation"]')?.closest('tr');
        if (machine) options.push(machine);
        if (options.length) {
            const row = make('tr', 'os-upload-options-toggle');
            const cell = row.insertCell();
            cell.colSpan = 2;
            const button = make('button', 'os-workflow-button', 'További beállítások');
            button.type = 'button';
            const ids = options.map((option, index) => {
                option.classList.add('os-upload-option');
                return option.id || (option.id = `os-upload-option-${index}`);
            });
            button.setAttribute('aria-controls', ids.join(' '));
            const setOptions = open => {
                form.classList.toggle('os-upload-options-open', open);
                button.setAttribute('aria-expanded', String(open));
            };
            setOptions(options.some(option => option.querySelector('input:checked')));
            button.addEventListener('click', () => setOptions(button.getAttribute('aria-expanded') === 'false'));
            cell.append(button);
            options[0].before(row);
        }
        styleWorkflowFields(form, fields);
        return true;
    }

    function styleRequests(page) {
        const tables = [...page.querySelectorAll('table')];
        const titleLink = 'a[href*="/requestd/"]';
        const results = [...page.querySelectorAll(titleLink)].find(anchor => anchor.closest('table'))?.closest('table') ??
            tables.find(table => [...table.rows].slice(0, 2).some(row =>
                [...row.cells].some(cell => /^(?:a film címe|filmcím)$/i.test(textOf(cell)))));
        const movie = page.querySelector('form input[name="IDMovieImdb" i], form input.imdb-autocomplete');
        const form = movie?.form;
        const fields = movie?.closest('table');
        const editor = results && form?.contains(results) ? fields : form;
        if (!results && !editor) return false;

        page.classList.add('os-requests');
        for (const heading of page.querySelectorAll('h1, h2, h3, h4, legend, strong, b')) {
            if (/^felirat igénylése$/i.test(textOf(heading))) heading.classList.add('os-off');
        }
        for (const anchor of page.querySelectorAll('a[href*="//ai.opensubtitles.com" i]')) {
            const box = anchor.closest('.msg');
            if (box && !box.querySelector('form') && (!results || !box.contains(results))) box.classList.add('os-off');
        }
        const ownRequests = [...page.querySelectorAll('a')].find(anchor => /^saját kéréseim$/i.test(textOf(anchor)));
        const toolbar = make('div', 'os-request-toolbar');
        if (ownRequests) toolbar.append(ownRequests);
        if (editor && (!results || !editor.contains(results))) {
            const button = make('button', 'os-workflow-button os-workflow-primary', 'Új kérés');
            button.type = 'button';
            if (!editor.id) editor.id = 'os-request-editor';
            button.setAttribute('aria-controls', editor.id);
            const setEditor = open => {
                editor.hidden = !open;
                button.setAttribute('aria-expanded', String(open));
            };
            styleWorkflowFields(form, fields);
            editor.classList.add('os-request-editor');
            // Leave prefilled requests and server-side validation feedback visible.
            setEditor(Boolean(movie.value || form.querySelector('textarea')?.value ||
                form.querySelector('.error, [role="alert"]')));
            button.addEventListener('click', () => {
                const open = editor.hidden;
                setEditor(open);
                if (open) movie.focus();
            });
            toolbar.append(button);
            const wrapper = editor.parentElement;
            if (wrapper.matches('.msg, fieldset') && (!results || !wrapper.contains(results))) {
                wrapper.classList.add('os-request-controls');
            }
            editor.before(toolbar);
        } else if (ownRequests && results) {
            results.before(toolbar);
        }

        if (results) {
            const viewport = make('div', 'os-request-list');
            results.before(viewport);
            viewport.append(results);
            for (const row of results.rows) {
                const title = row.querySelector(titleLink)?.closest('td');
                if (!title) continue;
                title.classList.add('os-request-title');
                row.classList.add('os-request-result');
            }
        }
        return true;
    }

    function alignCarouselRatings(carousel) {
        const align = () => {
            for (const caption of carousel.querySelectorAll('.slide_inner > .caption')) {
                if (!caption.querySelector('br')) continue;
                const copy = caption.cloneNode(true);
                copy.querySelectorAll('br').forEach(node => node.replaceWith('\n'));
                const lines = copy.textContent.trim().split(/\n+/);
                const rating = lines.at(-1).trim();
                if (lines.length < 2 || !/^\d{1,2}(?:[.,]\d+)?\s*\/\s*10$/.test(rating)) continue;
                caption.textContent = clean(lines.slice(0, -1).join(' '));
                caption.after(make('span', 'os-home-carousel-rating', rating));
            }
        };
        align();
        new MutationObserver(align).observe(carousel, { childList: true, subtree: true });
    }

    function styleHome(page) {
        const sections = [...page.querySelectorAll(':scope > fieldset:has(table.smalltable)')];
        const headingLink = section => section.querySelector('legend a');
        const latest = sections.find(section =>
            /\/search\/sublanguageid-[^/]+\/?$/.test(headingLink(section)?.pathname ?? '') ||
            /^(új feliratok|new subtitles)$/i.test(textOf(headingLink(section)))
        );
        if (!latest) return false;

        page.classList.add('os-home', 'os-wide');
        page.querySelector('#msg.msg.hint')?.classList.add('os-off');
        const layout = make('div', 'os-home-layout');
        latest.before(layout);
        const priority = section => {
            const path = headingLink(section)?.pathname ?? '';
            if (section === latest) return 0;
            if (path.includes('/subfeatured-on')) return 1;
            if (/\/subadddate-[^/]+\/sort-7/.test(path)) return 2;
            return 4;
        };
        const carousel = page.querySelector(':scope > #multiple_slides_visible');
        const items = sections.map(section => ({ node: section, order: priority(section) }));
        if (carousel) {
            carousel.classList.add('os-home-carousel');
            alignCarouselRatings(carousel);
            items.push({ node: carousel, order: 3 });
        }
        items.sort((a, b) => a.order - b.order);
        for (const { node } of items) layout.append(node);

        const summary = latest.querySelector('table.smalltable');
        const tiles = make('ul', 'os-home-new');
        const posters = new Map();
        const hungarian = /^\/hu(?:\/|$)/i.test(location.pathname) ||
            /^hu(?:-|$)/i.test(document.documentElement.lang);
        for (const row of summary.rows) {
            const title = row.querySelector('a[href*="/subtitles/"]');
            if (!title) continue;

            const name = textOf(title);
            const tile = make('li', 'os-home-tile');
            const cover = make('div', 'os-cover os-home-cover');
            const titleLink = link(title.href, name, 'os-home-title');
            titleLink.title = title.title || name;
            tile.append(cover, titleLink);

            const data = make('div', 'os-home-tile-links');
            const download = row.querySelector('a[href*="/subtitleserve/"], a[href*="/download/sub/"]');
            if (download) data.append(link(download.href, hungarian ? 'Letöltés' : 'Download'));
            const imdb = row.querySelector('a[href*="imdb.com/title/"]');
            const imdbId = imdb?.href.match(/imdb\.com\/title\/(tt\d+)/i)?.[1];
            if (imdbId) {
                const rating = textOf(imdb);
                const imdbLink = link('https://www.imdb.com/title/' + imdbId + '/',
                    rating && Number(rating) > 0 ? 'IMDb ' + rating : 'IMDb');
                imdbLink.target = '_blank';
                imdbLink.rel = 'noopener noreferrer';
                data.append(imdbLink);
            }
            tile.append(data);
            tiles.append(tile);
            posters.set(tile, {
                cover, imdbId, listRelease: title.title || name,
                series: name.match(/^[„“"]([^"”]+)["”]\s+\S/)?.[1],
                year: Number(name.match(/\((\d{4})\)$/)?.[1])
            });
        }
        latest.classList.add('os-home-latest');
        if (tiles.childElementCount) {
            summary.classList.add('os-off');
            latest.append(tiles);
            const observer = new IntersectionObserver(entries => {
                for (const { target, isIntersecting } of entries) {
                    if (!isIntersecting) continue;
                    observer.unobserve(target);
                    loadPoster(posters.get(target));
                    posters.delete(target);
                }
            }, { rootMargin: '120px' });
            for (const tile of tiles.children) observer.observe(tile);
        }
        return true;
    }

    for (const row of rows) {
        if (row.cells.length !== head?.cells.length) continue;
        for (const column of waste) row.cells[column].classList.add('os-off');
    }
    const styled = rows.filter(addCard).length;
    const content = table?.closest('.content') ?? home ?? searchPage ?? workflowPage;
    if (styled || waste.length) content?.querySelector('#msg.msg.hint')?.classList.add('os-off');
    if (styled) {
        head?.classList.add('os-off');
        content?.classList.add('os-wide');
        table.classList.add('os-list');
        if (filmPage) styleFilmPage(content);
    }
    const homeStyled = home && styleHome(home);
    const workflowStyled = workflowPage && (workflow === 'upload' ? styleUpload(workflowPage) : styleRequests(workflowPage));
    if (workflowStyled) workflowPage.classList.add('os-workflow');

    const style = make('style');
    style.textContent = `
        .os-off, #search_results .os-row > td:not(.os-cell) { display: none !important; }
        @media (min-width: 776px) {
            .content.os-wide { width: min(1000px, calc(100% - 16px)); }
        }
        table#search_results.os-list { width: 100%; margin-top: 5px; table-layout: fixed; }
        #search_results .os-row { cursor: auto; }
        #search_results .os-expandable { cursor: pointer; }
        #search_results .os-row:hover { background-image: none; }
        #search_results .os-expandable:focus-visible { outline: 2px solid #185da0; outline-offset: -2px; }
        #search_results .os-cell { padding: 3px 4px; white-space: normal; vertical-align: top; }
        .os-card { display: flex; align-items: flex-start; gap: 7px; line-height: 1.3; }
        .os-body > div:empty { display: none; }
        .os-cover { display: block; flex: 0 0 124px; min-height: 182px; cursor: default; }
        .os-cover img { display: block; width: 124px; height: 182px; object-fit: contain; }
        .os-body {
            display: flex; flex: 1; flex-direction: column; align-self: stretch;
            min-width: 0; overflow-wrap: anywhere;
        }
        .os-line { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
        .os-card-heading { margin-block-end: 1lh; }
        .os-flag .flag { margin: 0; }
        .os-title { font-size: 14px; font-weight: bold; }
        .os-title-group { min-width: 0; }
        .os-episode-code { white-space: nowrap; font-size: 14px; }
        .os-detail-panel { overflow: hidden; overflow-anchor: none; cursor: auto; }
        .os-detail-content {
            padding: 8px 10px; margin-top: 5px; background: #f8fbf5;
            border-top: 1px solid #c9d6bb; color: #454545; cursor: auto;
            overflow-wrap: anywhere;
        }
        .os-cell:has(.os-cover) .os-detail-content { padding-inline-start: 131px; }
        .os-detail-panel h3 { margin: 0 0 5px; font-size: 12px; letter-spacing: normal; }
        .os-detail-content > :is(section, .os-panel-footer) + :is(section, .os-panel-footer) {
            margin-top: 10px;
        }
        .os-panel-files { list-style: none; padding: 0; margin: 0; }
        .os-panel-files li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
        .os-panel-files li + li { margin-top: 4px; }
        .os-panel-files small { flex: 0 0 auto; }
        .os-panel-note { margin: 0; white-space: pre-wrap; }
        .os-panel-status { margin: 0; }
        .os-panel-buttons, .os-panel-discussion-header, .os-panel-footer {
            display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px;
        }
        .os-panel-file-tools { margin-top: 5px; }
        .os-detail-panel .os-panel-button {
            display: inline-block; box-sizing: border-box; max-width: 100%; padding: 4px 8px;
            border: 1px solid #c9d6bb; border-radius: 3px; background: #fff;
            color: #185da0; font: inherit; line-height: 1.3; text-decoration: none;
            overflow-wrap: anywhere; cursor: pointer;
        }
        .os-detail-panel .os-panel-primary {
            background: #d8edbb; border-color: #9ab975; color: #28461e; font-weight: bold;
        }
        .os-detail-panel .os-panel-button:not(:disabled):hover { background: #e8f4d5; }
        .os-detail-panel .os-panel-button:focus-visible { outline: 2px solid #185da0; outline-offset: 2px; }
        .os-detail-panel .os-panel-button:disabled { color: #565f54; cursor: default; }
        .os-feedback-status:empty { display: none; }
        .os-panel-footer, .os-panel-discussion-header { justify-content: space-between; }
        .os-panel-discussion-header h3 { margin: 0; }
        .os-panel-discussion, .os-panel-footer { border-top: 1px solid #d6e0cb; padding-top: 8px; }
        .os-comment-editor { margin: 6px 0 0; }
        .os-comment-input {
            display: block; box-sizing: border-box; width: 100%; padding: 6px 8px; margin: 0 0 5px;
            min-height: 60px; resize: vertical; font: inherit; color: #333; background: #fff;
            border: 1px solid #c9d6bb; border-radius: 3px;
        }
        .os-panel-comment-preview:not(:empty) { margin-top: 5px; }
        .os-panel-comments { list-style: none; margin: 0 0 5px; padding: 0; }
        .os-panel-comments li { padding: 5px 0; }
        .os-panel-comments li + li { border-top: 1px solid #e0e7d8; }
        .os-panel-comment-meta { margin: 0 0 2px; color: #575e52; }
        .os-panel-comment-text {
            display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3;
            overflow: hidden; margin: 0;
        }
        .os-actions { margin-left: auto; justify-content: flex-end; }
        .os-card-date { white-space: nowrap; font-variant-numeric: tabular-nums; }
        .os-footer { margin-top: auto; padding-top: 3px; }
        .os-imdb { display: inline-flex; align-items: center; gap: 3px; }

        .os-header-centered .header {
            display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
            align-items: center; gap: 5px 12px; height: auto; padding: 6px 12px 4px;
        }
        .os-header-centered > div:empty:has(+ .header),
        .os-header-centered .header > .logo > img[itemprop="logo"][width="0"][height="0"] {
            display: none;
        }
        .os-header-centered .header > .top_info { display: contents; }
        .os-header-centered .header > .logo { grid-area: 1 / 2; justify-self: center; text-align: center; }
        .os-header-centered .logo a img { display: block; margin-inline: auto; }
        .os-header-count { display: block; color: #707070; font-size: 11px; }
        .os-header-centered .header .top_info_left,
        .os-header-centered .header .top_info_right {
            float: none; width: auto; min-width: 0; padding: 0; border: 0;
        }
        .os-header-centered .header .top_info_left { grid-area: 1 / 1; justify-self: start; }
        .os-header-centered .header .top_info_right { grid-area: 1 / 3; justify-self: end; }

        .os-header-centered .bar { height: auto; margin: 3px 0 0; }
        .os-header-centered:has(#search_field #searchform) .bar { padding-bottom: 10px; }
        .os-header-centered .bar > ul { display: flex; justify-content: center; flex-wrap: wrap; }
        .os-header-centered .bar li { float: none; }
        .os-header-centered #search_field { background-image: none; padding: 3px 8px; }
        .os-header-centered .os-search-row {
            display: flex; align-items: center; justify-content: center; flex-wrap: wrap;
            min-height: 40px; gap: 4px 8px;
        }
        .os-header-centered .os-search-row::before {
            content: ''; flex: 0 0 42px; height: 40px;
            background: url('https://static.opensubtitles.org/gfx/css/barbg.gif') center no-repeat;
        }
        .os-header-centered #search_text {
            box-sizing: border-box; width: min(320px, 100%); height: 26px; margin: 0;
        }
        .os-header-centered #search_submit {
            appearance: none !important; box-sizing: border-box; height: 26px; margin: 0; padding: 0 10px;
            border: 1px solid #9cbe80 !important; border-radius: 4px !important;
            background: #d7edbc !important; color: #233020 !important; font: inherit; font-weight: 600;
        }
        .os-header-centered #search_submit:hover { background: #c9e6a8 !important; }
        .os-header-centered #search_submit:focus-visible { outline: 2px solid #185da0; outline-offset: 2px; }
        .os-header-centered .os-search-row .ui-multiselect { min-height: 26px; margin: 0; }
        .os-search-advanced a, .os-filter-more {
            display: inline-flex; align-items: center; box-sizing: border-box; min-height: 26px;
            padding: 2px 8px; border: 1px solid #9ec068; border-radius: 4px; background: #f8fbf5;
            color: #185da0; text-decoration: none; white-space: nowrap;
        }
        :is(.os-search-advanced a, .os-filter-more):is(:hover, [aria-expanded="true"]) { background: #e8f4d5; }
        .os-search-indicator { display: contents; }

        .os-advanced-panel { padding: 4px 4px 6px; }
        .os-filter-groups {
            display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
        }
        .os-filter-groups > fieldset {
            min-width: 0; margin: 0 !important; padding: 8px 10px 10px;
            border: 1px solid #c9d6bb !important; border-radius: 4px; background: #f8fbf5;
        }
        .os-filter-groups > fieldset:last-child:nth-child(odd) { grid-column: 1 / -1; }
        .os-filter-groups legend {
            margin: 0; padding: 2px 6px; border: 0; border-radius: 3px; background: #e8f4d5;
            color: #233020; font-weight: 600;
        }
        .os-filter-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 10px; }
        .os-filter-groups > fieldset:last-child:nth-child(odd) .os-filter-fields {
            grid-template-columns: repeat(4, minmax(0, 1fr));
        }
        .os-filter-field { display: grid; align-content: start; gap: 3px; min-width: 0; }
        .os-filter-values { display: flex; align-items: center; gap: 4px; min-width: 0; }
        .os-filter-fields :is(input[type="text"], select) {
            box-sizing: border-box; width: 100%; min-width: 0; min-height: 26px; padding: 3px 6px;
            border: 1px solid #aebfa2; border-radius: 4px; background: #fff; color: #233020; font: inherit;
        }
        .os-filter-fields select[name$="Sign"] { flex: 0 0 42px; }
        .os-filter-check { display: flex; align-items: center; gap: 6px; min-width: 0; cursor: pointer; }
        .os-filter-field.os-filter-check { flex-direction: row-reverse; justify-content: flex-end; }
        .os-filter-check input { flex: 0 0 auto; margin: 0; accent-color: #577e32; }
        .os-filter-flags {
            grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
            gap: 5px 10px; padding-top: 6px;
        }
        .os-filter-extra { grid-column: 1 / -1; }
        .os-filter-more { margin-top: 8px; }
        @media (max-width: 760px) {
            .os-filter-groups { grid-template-columns: minmax(0, 1fr); }
            .os-filter-groups > fieldset:last-child:nth-child(odd) .os-filter-fields {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }

        ul.ui-autocomplete.os-suggestions {
            position: fixed !important; z-index: 9999 !important; box-sizing: border-box;
            top: var(--os-suggest-top, auto) !important; bottom: var(--os-suggest-bottom, auto) !important;
            left: var(--os-suggest-left, auto) !important; width: var(--os-suggest-width, 440px) !important;
            max-height: var(--os-suggest-height, 380px); overflow: auto; overscroll-behavior: contain;
            margin: 0; padding: 4px; background: #fff; border: 1px solid #aebea0;
            border-radius: 5px; box-shadow: 0 5px 16px #23371f26; font: inherit;
        }
        .os-suggestions > li.s { margin: 0; padding: 0; }
        .os-suggestions > li.s + li.s { border-top: 1px solid #e8eee1; }
        .os-suggestions > li.s > :is(a, .ui-menu-item-wrapper) {
            display: grid; grid-template-columns: 35px minmax(0, 1fr) max-content;
            grid-template-rows: auto auto; align-items: center; gap: 2px 9px;
            padding: 5px 7px; margin: 0; border: 0; border-radius: 3px; cursor: pointer;
            color: #233020; text-decoration: none; background: none;
        }
        .os-suggestions > li.s > :is(a, .ui-menu-item-wrapper):hover,
        .os-suggestions > li.s > :is(.ui-state-focus, .ui-state-active),
        .os-suggestions > li.s.ui-state-focus > :is(a, .ui-menu-item-wrapper) {
            background: #e7f2d8; color: #233020;
        }
        .os-suggestions li.s .thumb {
            grid-area: 1 / 1 / 3 / 2; float: none; margin: 0; width: 35px; height: 50px;
            object-fit: cover; border-radius: 2px;
        }
        .os-suggestions li.s .title {
            grid-area: 1 / 2; align-self: end; float: none; margin: 0;
            font-size: 14px; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere;
        }
        .os-suggestions li.s .year {
            grid-area: 2 / 2; align-self: start; float: none; margin: 0; color: #555f51;
            font-size: 12px; line-height: 1.25;
        }
        .os-suggestions li.s .count {
            grid-area: 1 / 3 / 3 / 4; float: none; margin: 0; color: #414c3d;
            font-size: 11px; font-style: normal; text-align: end;
        }
        .os-suggestions li.s :is(br, .clear) { display: none; }

        .os-film-summary {
            display: flex; align-items: flex-start; gap: 15px; padding: 12px; margin-block: 10px 12px;
            border: 1px solid #c9d6bb; border-radius: 4px; background: #f8fbf5;
        }
        .os-film-summary-cover { flex-basis: 100px; min-height: 0; }
        .os-film-summary-cover img { width: 100px; height: 150px; }
        .os-film-summary-body { flex: 1; min-width: 0; overflow-wrap: anywhere; }
        .os-film-summary h1 {
            margin: 0 0 7px; padding: 0; font-size: 23px; line-height: 1.2;
            color: #233020; text-align: start;
        }
        .os-film-summary-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; }
        .os-film-summary-details { margin-top: 9px; }
        .os-film-summary-details summary { width: fit-content; color: #185da0; cursor: pointer; }
        .os-film-summary-details p { max-width: 85ch; margin: 7px 0 0; line-height: 1.5; }
        .os-film-results-heading { margin: 0 0 5px; font-size: 15px; text-align: start; }
        .content.os-film-page { width: min(1000px, calc(100% - 16px)); }
        .os-film-page #search_results .os-row > .os-cell { padding: 6px 9px; }
        .os-film-page > #n3twork { display: none; }
        .os-film-page .os-card-heading { margin-block-end: 0; }
        .os-film-page .os-body { gap: 3px; }
        .os-film-page .os-title { min-width: 0; overflow-wrap: anywhere; }
        .os-film-page :is(.os-film-releases, .os-subtitle-filename) { display: none; }
        .os-film-page .os-row[aria-expanded="true"] .os-film-releases { display: block; }
        .os-film-page .os-actions > a {
            padding: 3px 8px; border: 1px solid #bacdae; border-radius: 3px;
            background: #f8fbf5; color: #185da0; text-decoration: none;
        }
        .os-film-page .os-actions > a:hover { background: #e8f4d5; }
        .content.os-workflow { width: min(1000px, calc(100% - 16px)); margin-inline: auto; }
        .os-workflow > #n3twork, .os-workflow [hidden].os-request-editor { display: none !important; }
        .os-upload-panel, .os-request-editor {
            box-sizing: border-box; max-width: 760px; margin: 10px auto; padding: 14px;
            border: 1px solid #c9d6bb; border-radius: 4px; background: #f8fbf5; text-align: start;
        }
        .os-upload-panel > h1 {
            margin: 0 0 12px; font-size: 22px; text-align: start; color: #233020;
        }
        .os-upload-panel > .hint {
            margin-block: 8px; padding: 7px 9px; background-image: none; line-height: 1.45;
        }
        .os-workflow-fields { width: 100%; }
        .os-workflow-fields > tbody { display: block; }
        .os-workflow-fields > tbody > tr {
            display: grid; grid-template-columns: minmax(135px, 30%) minmax(0, 1fr);
            align-items: start; gap: 5px 12px; padding-block: 4px;
        }
        .os-workflow-fields > tbody > tr > td {
            box-sizing: border-box; width: auto !important; min-width: 0; padding: 0;
            background: transparent !important; white-space: normal; overflow-wrap: anywhere;
        }
        .os-workflow-fields > tbody > tr > td:only-child { grid-column: 1 / -1; }
        .os-workflow-fields h3 {
            margin: 6px 0 1px; padding: 5px 0; border-top: 1px solid #d5e0cb;
            color: #233020; font-size: 14px;
        }
        .os-workflow-fields > tbody > tr:has(h3):first-child h3 { border-top: 0; }
        .os-workflow-fields > tbody > tr > td:first-child:not(:only-child) { padding-top: 6px; }
        .os-workflow-fields :is(input:not([type]), input[type="text"], select, textarea) {
            box-sizing: border-box; width: min(100%, 430px); min-height: 30px;
            border: 1px solid #aebfa2; border-radius: 4px; background: #fff;
            padding: 5px 7px; color: #233020; font: inherit;
        }
        .os-workflow-fields textarea { min-height: 80px; resize: vertical; }
        .os-workflow-fields td:has(> input[name="IDMovieImdb"]) > a {
            display: block; width: fit-content; margin-top: 4px; white-space: normal;
        }
        .os-workflow-fields input[type="file"] {
            box-sizing: border-box; display: block; width: min(100%, 430px); max-width: 100%;
            border: 1px dashed #aebfa2; border-radius: 4px; padding: 8px; background: #fff;
        }
        .os-upload-file-names { display: block; margin-top: 4px; white-space: pre-line; }
        .os-upload-file-names:empty { display: none; }
        .os-workflow-fields input::file-selector-button { margin-inline-end: 8px; }
        .os-workflow-button, .os-workflow-fields :is(input[type="submit"], input[type="reset"]) {
            padding: 5px 10px; min-height: 28px; border: 1px solid #bacdae; border-radius: 4px;
            background: #fff; color: #185da0; font: inherit; cursor: pointer;
        }
        .os-workflow-fields input::file-selector-button {
            padding: 5px 10px; border: 1px solid #bacdae; border-radius: 4px;
            background: #f8fbf5; color: #185da0; font: inherit; cursor: pointer;
        }
        .os-workflow-primary, .os-workflow-fields input[type="submit"] {
            background: #d7edbc; color: #233020; border-color: #9cbe80; font-weight: 600;
        }
        .os-workflow-fields input:disabled { opacity: .6; cursor: default; }
        .os-workflow :is(a, button, input, select, textarea):focus-visible {
            outline: 2px solid #185da0; outline-offset: 2px;
        }
        .os-workflow-fields .os-upload-options-toggle { margin-top: 4px; }
        .os-upload-option input[type="checkbox"] + img { display: none; }
        .os-workflow-form:not(.os-upload-options-open) .os-upload-option:has(input[type="checkbox"]) {
            display: none !important;
        }
        .os-request-toolbar {
            display: flex; justify-content: flex-end; align-items: center;
            flex-wrap: wrap; gap: 8px 14px; margin: 10px 0;
        }
        .os-request-editor { width: 100%; max-width: none; }
        .os-request-controls { margin: 0; padding: 0; border: 0; background: transparent; }
        .os-requests > h1 { margin: 10px 0 0; font-size: 22px; color: #233020; text-align: start; }
        .os-request-editor > fieldset { margin: 0; padding: 0; border: 0; }
        .os-request-list {
            max-width: 100%; overflow-x: auto; margin-block: 10px; border: 1px solid #c9d6bb;
            border-radius: 4px;
        }
        .os-request-list > :is(table, #search_results) { width: 100% !important; border: 0; margin: 0; }
        .os-request-list :is(td, th) { padding: 5px 7px; vertical-align: middle; }
        .os-request-list :is(input:not([type]), input[type="text"], select) {
            box-sizing: border-box; max-width: 100%; min-height: 26px; padding: 3px 6px;
            border: 1px solid #aebfa2; border-radius: 4px; background: #fff;
        }
        .os-request-list :is(img, input[type="image"]) { vertical-align: middle; }
        .os-request-list :is(th, td):has(input:not([type]), input[type="text"]):has(img, input[type="image"]) {
            white-space: nowrap;
        }
        .os-request-list :is(th, td):has(img, input[type="image"]) :is(input:not([type]), input[type="text"]) {
            max-width: calc(100% - 24px); margin-inline-end: 4px; vertical-align: middle;
        }
        .os-request-list :is(th, td):has(input:not([type]), input[type="text"]) :is(a:has(img), img, input[type="image"]) {
            position: static !important; float: none !important; margin: 0 !important; vertical-align: middle;
        }
        .os-request-list .os-request-result > td { background: #f1f1f1 !important; }
        .os-request-list .os-request-result:nth-child(even) > td { background: #eef7df !important; }
        .os-request-list .os-request-title { text-align: start; overflow-wrap: anywhere; }
        .os-request-list .os-request-title a { font-weight: 600; }
        @media (max-width: 600px) {
            .os-workflow-fields > tbody > tr { grid-template-columns: minmax(0, 1fr); gap: 3px; }
            .os-workflow-fields > tbody > tr > td:first-child:not(:only-child) { padding-top: 0; }
            .os-request-list > table, .os-request-list > table > tbody { display: block; }
            .os-request-list tr {
                display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 5px 8px;
            }
            .os-request-list .os-request-result:nth-child(even) { background: #eef7df; }
            .os-request-list .os-request-result:nth-child(odd) { background: #f1f1f1; }
            .os-request-list .os-request-result > td {
                box-sizing: border-box; width: auto !important; min-width: 0; padding: 0;
                border: 0; background: transparent !important;
            }
            .os-request-list .os-request-result > .os-request-title { order: -1; flex-basis: 100%; }
            .os-request-list :is(input, select) { box-sizing: border-box; max-width: 100%; }
        }
        @media (max-width: 460px) {
            .os-suggestions li.s .count { max-width: 82px; overflow-wrap: anywhere; }
            .os-film-summary { gap: 10px; padding: 9px; }
            .os-film-summary-cover { flex-basis: 75px; }
            .os-film-summary-cover img { width: 75px; height: 112px; }
        }

        .content.os-home { width: min(1000px, calc(100% - 16px)); }
        .os-home > :is(#n3twork, .right_side_fixed, .right_side_scroll, fieldset:has(#why_use_button)) {
            display: none !important;
        }
        .os-home-layout {
            display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
            align-items: start; gap: 12px; margin-block: 12px;
        }
        .os-home-layout > fieldset {
            float: none !important; width: auto !important; min-width: 0;
            margin: 0; padding: 8px; border: 1px solid #c9d6bb; background: #f8fbf5;
        }
        .os-home-layout legend { margin: 0; padding: 3px 8px; font-size: 13px; font-weight: bold; }
        .os-home-layout table.smalltable { width: 100%; }
        .os-home-layout .smalltable th:first-child { width: auto !important; }
        .os-home-layout .smalltable :is(td, th) { padding: 5px 4px; }
        .os-home-layout .smalltable td:first-child { overflow-wrap: anywhere; }
        .os-home-latest, .os-home-carousel { grid-column: 1 / -1; }
        .os-home-carousel { width: 100%; max-width: 760px; justify-self: center; overflow-x: auto; }
        .os-home-carousel:empty { display: none; }
        #multiple_slides_visible.os-home-carousel .slide_inner {
            box-sizing: border-box; height: 186px; padding: 4px 6px;
            display: grid; grid-template-rows: 142px 14px 14px; row-gap: 3px;
            justify-items: center; border: 1px solid #dbe3d3; border-radius: 3px;
        }
        #multiple_slides_visible.os-home-carousel .slide_inner > .photo_link {
            width: 95px; height: 142px; margin: 0; background: #e6ecdf;
        }
        #multiple_slides_visible.os-home-carousel .photo_link img {
            display: block; width: 100%; height: 100%; object-fit: cover;
        }
        #multiple_slides_visible.os-home-carousel .slide_inner > .caption {
            display: block; width: 100%; min-width: 0;
            overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
            margin: 0; padding: 0; font-size: 12px; line-height: 14px; font-weight: bold;
        }
        #multiple_slides_visible.os-home-carousel .slide_inner > .caption ~ :is(p, span, small, div, a) {
            margin: 0; font-size: 11px; line-height: 14px; color: #454545;
            font-variant-numeric: tabular-nums; white-space: nowrap;
        }
        .os-home-new {
            display: grid; grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
            gap: 8px; margin: 0; padding: 0; list-style: none;
        }
        .os-home-tile {
            display: grid; grid-template-rows: auto 34px auto; min-width: 0; gap: 7px;
            padding: 8px; background: #fff; border: 1px solid #dbe3d3;
        }
        .os-home-tile:nth-child(odd) { background: #eef7df; }
        .os-home-cover, .os-home-tile:not(:has(.os-home-cover))::before {
            width: min(120px, 100%); min-height: 0; aspect-ratio: 2 / 3;
            justify-self: center; background: #e6ecdf;
        }
        .os-home-tile:not(:has(.os-home-cover))::before {
            content: '';
        }
        .os-home-cover img { width: 100%; height: 100%; object-fit: cover; }
        .os-home-title {
            display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
            overflow: hidden; overflow-wrap: anywhere; text-align: center;
            font-size: 13px; font-weight: bold; line-height: 17px;
        }
        .os-home-tile-links {
            display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px;
            border-top: 1px solid #dbe3d3; padding-top: 6px; font-variant-numeric: tabular-nums;
        }
        @media (max-width: 640px) {
            .os-home-layout { grid-template-columns: minmax(0, 1fr); gap: 8px; }
        }
    `;
    document.head.append(style);
    if (styled || homeStyled || searchPage || workflowStyled) centerHeader(content);
})();
