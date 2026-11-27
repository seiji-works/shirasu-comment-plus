// ==UserScript==
// @name         Shirasu Danmaku
// @namespace    local.shirasu
// @version      0.2.0
// @description  シラス弾幕・歯車設定付き
// @match        https://shirasu.io/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
    'use strict';

    const key = 'shirasu-danmaku-settings-v2';
    const defaults = { enabled: true, size: 32, opacity: 90, speed: 8,
        range: 50, lanes: 10, name: false, outline: true, color: '#ffffff' };
    let settings = { ...defaults };
    try { settings = { ...defaults, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch (_) {}
    const seen = new Set();
    let lane = 0;
    let page = location.href;
    const layer = document.createElement('div');
    Object.assign(layer.style, { position: 'fixed', overflow: 'hidden',
        pointerEvents: 'none', zIndex: '2147483645' });
    document.body.appendChild(layer);

    const host = document.createElement('div');
    Object.assign(host.style, { position: 'fixed', bottom: '20px', left: '20px', zIndex: '2147483647' });
    document.body.appendChild(host);
    const ui = host.attachShadow({ mode: 'open' });
    ui.innerHTML = `
        <style>
            :host { font: 15px sans-serif; color: #fff; }
            button { cursor: pointer; background: #214555; color: white; border: 1px solid #678; border-radius: 6px; padding: 8px 12px; font: inherit; }
            #gear { font-size: 24px; }
            #panel { background: #20252b; border: 1px solid #678; border-radius: 10px; padding: 14px; width: 290px; max-width: 80vw; max-height: 70vh; overflow: auto; margin-bottom: 8px; box-shadow: 0 4px 20px #0008; }
            label { display: block; margin: 9px 0; }
            input[type=range] { width: 100%; }
            output { float: right; }
            [hidden] { display: none !important; }
        </style>
        <div id="panel" hidden>
            <strong>弾幕設定 v0.2.0</strong>
            <label><input type="checkbox" id="enabled"> 弾幕表示</label>
            <label>文字サイズ <output id="sizeOut"></output><input id="size" type="range" min="12" max="80"></label>
            <label>不透明度 <output id="opacityOut"></output><input id="opacity" type="range" min="10" max="100"></label>
            <label>横断時間 <output id="speedOut"></output><input id="speed" type="range" min="3" max="30"></label>
            <label>表示範囲 <output id="rangeOut"></output><input id="range" type="range" min="10" max="100"></label>
            <label>最大段数 <output id="lanesOut"></output><input id="lanes" type="range" min="1" max="20"></label>
            <label><input type="checkbox" id="name"> 投稿者名を表示</label>
            <label><input type="checkbox" id="outline"> 黒縁</label>
            <label>文字色 <input type="color" id="color"></label>
            <button id="test">テスト弾幕</button> <button id="reset">初期化</button> <button id="close">閉じる</button>
        </div>
        <button id="gear" title="弾幕設定" aria-label="弾幕設定">⚙</button>`;
    const get = id => ui.getElementById(id);
    const units = { size: 'px', opacity: '%', speed: '秒', range: '%', lanes: '段' };

    function syncControls() {
        for (const id of Object.keys(defaults)) {
            const input = get(id);
            if (input.type === 'checkbox') input.checked = settings[id];
            else input.value = settings[id];
            if (units[id]) get(id + 'Out').textContent = settings[id] + units[id];
        }
    }
    function save() {
        try { localStorage.setItem(key, JSON.stringify(settings)); } catch (_) {}
    }
    function resize() {
        const video = document.querySelector('video');
        if (!video || !settings.enabled) { layer.style.display = 'none'; return; }
        const r = video.getBoundingClientRect();
        Object.assign(layer.style, { display: 'block', top: r.top + 'px', left: r.left + 'px',
            width: r.width + 'px', height: r.height * settings.range / 100 + 'px' });
    }
    function flow(text, name = '') {
        resize();
        if (!settings.enabled || !layer.clientWidth || !layer.clientHeight) return;
        const el = document.createElement('div');
        el.textContent = settings.name && name ? name + '：' + text : text;
        const rowHeight = settings.size + 10;
        const rows = Math.max(1, Math.min(settings.lanes, Math.floor(layer.clientHeight / rowHeight)));
        Object.assign(el.style, { position: 'absolute', left: layer.clientWidth + 'px',
            top: (lane++ % rows) * rowHeight + 'px', whiteSpace: 'nowrap',
            fontSize: settings.size + 'px', fontWeight: 'bold', fontFamily: 'sans-serif',
            color: settings.color, opacity: settings.opacity / 100,
            textShadow: settings.outline ? '2px 2px 3px black, -2px -2px 3px black' : 'none' });
        layer.appendChild(el);
        const distance = layer.clientWidth + el.offsetWidth;
        const anim = el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(-${distance}px)` }],
            { duration: settings.speed * 1000, easing: 'linear' });
        anim.onfinish = () => el.remove();
    }
    function scan(initial = false) {
        for (const item of [...document.querySelectorAll('[role="listitem"]')].reverse()) {
            const body = item.querySelector('.y1hrnN6AvQKr6JpGVPP3')?.textContent?.trim();
            if (!body) continue;
            const name = item.querySelector('.GCetMIomyEeSt1mC25oZ')?.textContent || '';
            const time = item.querySelector('[aria-label="comment time"]')?.textContent || '';
            const id = JSON.stringify([time, name, body]);
            if (seen.has(id)) continue;
            seen.add(id);
            if (!initial) flow(body, name);
        }
    }
    for (const id of Object.keys(defaults)) {
        get(id).addEventListener('input', () => {
            const input = get(id);
            settings[id] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value;
            syncControls(); save(); resize();
        });
    }
    get('gear').onclick = () => { get('panel').hidden = !get('panel').hidden; };
    get('close').onclick = () => { get('panel').hidden = true; };
    get('test').onclick = () => flow('シラス弾幕テスト www', 'テスト');
    get('reset').onclick = () => { settings = { ...defaults }; syncControls(); save(); resize(); };
    document.addEventListener('keydown', e => {
        if (e.altKey && e.code === 'KeyD') { settings.enabled = !settings.enabled; syncControls(); save(); resize(); }
        if (e.altKey && e.code === 'KeyT') flow('シラス弾幕テスト www', 'テスト');
    });
    syncControls();
    setTimeout(() => {
        resize(); scan(true);
        setInterval(() => {
            resize();
            if (page !== location.href) { page = location.href; seen.clear(); layer.replaceChildren(); scan(true); }
            else scan();
        }, 500);
        console.log('Shirasu Danmaku v0.2.0 起動成功！');
    }, 2000);
})();
