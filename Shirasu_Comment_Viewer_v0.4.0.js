// ==UserScript==
// @name         Shirasu Comment Viewer
// @namespace    local.shirasu
// @version      0.4.0
// @description  シラスコメント別窓ビューアー
// @match        https://shirasu.io/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
    'use strict';

    let win = null;
    let timer = null;

    const button = document.createElement('button');
    button.textContent = 'コメント別窓';

    Object.assign(button.style, {
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: '2147483647',
        padding: '12px',
        fontSize: '18px',
        background: '#214555',
        color: 'white',
        borderRadius: '8px',
        cursor: 'pointer'
    });

    document.body.appendChild(button);

    button.onclick = () => {

        win = window.open(
            '',
            'ShirasuViewer',
            'popup=yes,width=700,height=900,resizable=yes'
        );

        if (!win) {
            alert('ポップアップを許可してください');
            return;
        }

        if (timer) clearInterval(timer);

        const doc = win.document;

        doc.title = 'Shirasu Comment Viewer v0.4.0';

        doc.body.innerHTML = `
        <style>
            body {
                margin: 0;
                background: #181818;
                color: #eeeeee;
                font-family: sans-serif;
            }

            #settings {
                position: sticky;
                top: 0;
                background: #214555;
                padding: 0;
                font-size: 14px;
                z-index: 100;
                line-height: 1.5;
            }

            #toolbar {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 5px 8px;
                flex-wrap: wrap;
                color: white;
            }
            #toolbar button {
                font: inherit;
                background: #315a6b;
                color: white;
                border: 1px solid #75929d;
                border-radius: 4px;
                cursor: pointer;
                padding: 2px 8px;
            }
            #toolbar button:focus-visible {
                outline: 2px solid white;
            }
            #options {
                padding: 8px 12px;
                color: white;
                border-top: 1px solid #75929d;
                line-height: 1.8;
            }
            #options[hidden] { display: none; }
            #gear { margin-left: auto; }
            #comments {
                padding: 4px 8px;
            }

            .comment {
                padding: 4px 5px;
                border-bottom: 1px solid #444;
                overflow-wrap: anywhere;
            }

            .header {
                display: flex;
                align-items: center;
                gap: 6px;
                margin-bottom: 0;
                color: #aaaaaa;
                font-size: 16px;
            }

            .icon {
                width: 24px;
                height: 24px;
                border-radius: 50%;
                object-fit: cover;
            }

            .message {
                line-height: 1.2;
                white-space: pre-wrap;
            }
        </style>

        <div id="settings">

            <div id="toolbar">
                <b title="Shirasu Comment Viewer v0.4.0">SCV</b>
                <span id="count" aria-live="off"></span>
                <button id="smaller" title="文字を小さく">A−</button>
                <span id="quickSize">28px</span>
                <button id="larger" title="文字を大きく">A＋</button>
                <button id="gear" aria-expanded="false" aria-controls="options" title="設定" aria-label="設定">⚙</button>
            </div>
            <div id="options" hidden>

            文字サイズ
            <input id="size" type="range"
                   min="12" max="72" value="28">
            <span id="sizeValue">28px</span>
            <br>
            行間
            <input id="lineHeight" type="range"
                   min="1" max="2" step="0.1" value="1.1">
            <span id="lineHeightValue">1.1</span>

            <br>
            コメント間隔
            <input id="spacing" type="range"
                   min="0" max="30" value="0">
            <span id="spacingValue">0px</span>

            <br>

            <label>
                <input id="showName" type="checkbox" checked>
                名前
            </label>

            <label>
                <input id="showIcon" type="checkbox" checked>
                アイコン
            </label>

            <label>
                <input id="showTime" type="checkbox" checked>
                時刻
            </label>

            <br>

            背景
            <select id="theme">
                <option value="dark">黒</option>
                <option value="light">白</option>
            </select>

            <br>
            フォント
            <select id="font">
                <option value="sans-serif">標準ゴシック</option>
                <option value="Meiryo, sans-serif">メイリオ</option>
                <option value="Yu Gothic, sans-serif">游ゴシック</option>
                <option value="BIZ UDPGothic, sans-serif">BIZ UDPゴシック</option>
                <option value="MS PGothic, sans-serif">MS Pゴシック</option>
                <option value="Yu Mincho, serif">游明朝</option>
                <option value="serif">標準明朝</option>
            </select>
            <br>
            <label><input id="bold" type="checkbox">本文を太字</label>
            <label><input id="numberAnon" type="checkbox" checked>匿名コメント連番</label>
            </div>

        </div>

        <div id="comments"></div>
        `;

        const get = id => doc.getElementById(id);
        const settingsKey = 'shirasu-comment-viewer-settings-v04';
        const settingIds = [
            'size', 'lineHeight', 'spacing', 'showName', 'showIcon',
            'showTime', 'theme', 'font', 'bold', 'numberAnon'
        ];

        // 設定だけ保存する。コメントや投稿者情報は保存しない。
        try {
            const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}');
            settingIds.forEach(id => {
                const el = get(id);
                if (!Object.hasOwn(saved, id)) return;
                if (el.type === 'checkbox') el.checked = saved[id] === true;
                else {
                    const previous = el.value;
                    el.value = saved[id];
                    if (!el.value) el.value = previous;
                }
            });
        } catch (error) {
            console.warn('SCV: 設定の読み込み失敗', error);
        }

        function saveSettings() {
            try {
                const settings = Object.fromEntries(settingIds.map(id => {
                    const el = get(id);
                    return [id, el.type === 'checkbox' ? el.checked : el.value];
                }));
                localStorage.setItem(settingsKey, JSON.stringify(settings));
            } catch (error) {
                console.warn('SCV: 設定の保存失敗', error);
            }
        }

        get('gear').onclick = () => {
            const options = get('options');
            options.hidden = !options.hidden;
            get('gear').setAttribute('aria-expanded', String(!options.hidden));
        };

        function changeSize(delta) {
            const size = get('size');
            size.value = Math.max(12, Math.min(72, Number(size.value) + delta));
            saveSettings();
            update();
        }

        get('smaller').onclick = () => changeSize(-2);
        get('larger').onclick = () => changeSize(2);
        get('options').addEventListener('input', () => {
            saveSettings();
            update();
        });

        let lastState = '';

        function update() {

            if (!win || win.closed) {
                clearInterval(timer);
                return;
            }
            const lineHeight = doc.getElementById('lineHeight').value;
            const spacing = doc.getElementById('spacing').value;

            doc.getElementById('lineHeightValue').textContent = lineHeight;
            doc.getElementById('spacingValue').textContent = spacing + 'px';
            const size = doc.getElementById('size').value;
            const showName = doc.getElementById('showName').checked;
            const showIcon = doc.getElementById('showIcon').checked;
            const showTime = doc.getElementById('showTime').checked;
            const theme = doc.getElementById('theme').value;
            const font = get('font').value;
            const bold = get('bold').checked;
            const numberAnon = get('numberAnon').checked;
            get('quickSize').textContent = size + 'px';

            doc.getElementById('sizeValue').textContent =
                size + 'px';

            doc.body.style.background =
                theme === 'dark' ? '#181818' : '#ffffff';

            doc.body.style.color =
                theme === 'dark' ? '#eeeeee' : '#111111';

            const items = document.querySelectorAll(
                '[role="listitem"]'
            );

            const comments = [];

            items.forEach(item => {

                const body = item.querySelector(
                    '.y1hrnN6AvQKr6JpGVPP3'
                )?.textContent?.trim();

                if (!body) return;

                const name = item.querySelector(
                    '.GCetMIomyEeSt1mC25oZ'
                )?.textContent || '';

                const time = item.querySelector(
                    '[aria-label="comment time"]'
                )?.textContent || '';

                const icon = item.querySelector(
                    'img'
                )?.src || '';

                comments.push({ body, name, time, icon });

            });

            const state = JSON.stringify({
                comments, size, showName,
                showIcon, showTime, theme,
                lineHeight, spacing, font, bold, numberAnon
            });

            if (state === lastState) return;
            lastState = state;

            const list = doc.getElementById('comments');
            list.replaceChildren();

            let anonymNumber = 0;

            comments.forEach(comment => {
                let displayName = comment.name;
                if (numberAnon && /^(?:anonym(?:ous)?|\[anonym(?:ous)?\])$/i.test(comment.name.trim())) {
                    anonymNumber++;
                    displayName = '[anonym] #' +
                        String(anonymNumber).padStart(3, '0');
                }

                const row = doc.createElement('div');
                row.className = 'comment';
                row.style.padding = spacing + 'px 5px';

                const header = doc.createElement('div');
                header.className = 'header';
                header.style.color = theme === 'dark' ? '#aaaaaa' : '#444444';

                if (showIcon && comment.icon) {
                    const img = doc.createElement('img');
                    img.className = 'icon';
                    img.src = comment.icon;
                    header.appendChild(img);
                }

                if (showName) {
                    const name = doc.createElement('span');
                    name.textContent = displayName;
                    header.appendChild(name);
                }

                if (showTime) {
                    const time = doc.createElement('span');
                    time.textContent = comment.time;
                    header.appendChild(time);
                }

                if (header.childElementCount) {
                    row.appendChild(header);
                }

                const message = doc.createElement('div');

                message.className = 'message';
                message.style.fontSize = size + 'px';
                message.style.fontFamily = font;
                message.style.fontWeight = bold ? 'bold' : 'normal';
                message.textContent = comment.body;
                message.style.lineHeight = lineHeight;

                row.appendChild(message);
                list.appendChild(row);

            });

            doc.getElementById('count').textContent =
                '取得：' + comments.length + '件';
        }

        update();

        timer = setInterval(update, 500);

        win.focus();
    };

})();
