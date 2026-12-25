// ═══════════════════════════════════════════════════════════════════════════════
// BENNY'S SHOW N SOUND — Scenes
//   Boot -> Title -> CategorySelect -> Wheel
// ═══════════════════════════════════════════════════════════════════════════════

function wheelHint() {
    const {scan, select, auto} = window.NarbeSwitchInput.hints();
    return (auto ? 'Auto Scan' : scan + ' to scan') + ' · ' + select + ' to choose';
}
function wheelHelp() {
    const select = window.NarbeSwitchInput.label('select');
    return 'Show n Sound. First pick a category. Under the wheel there are two buttons, Spin and Pause. ' +
        window.NarbeSwitchInput.menuHint() + ' Pause opens the menu, where you can start a new game or return to the main menu. ' +
        'Choose Spin. Press ' + select + ' again to stop the wheel. The picture grows and you hear its sound. ' +
        'Press ' + select + ' to return to the wheel.';
}

/**
 * Leave the game and hand control back to the hub.
 *
 * The hub runs apps in an iframe and listens for a `focusBackButton` message to
 * close it (index.html ~2611). Outside the hub there is no parent to tell, so we
 * navigate to the hub page directly. Same pattern as Football, Dice and Bowling.
 */
function exitToHub() {
    if (window.parent && window.parent !== window) {
        window.parent.postMessage({ action: 'focusBackButton' }, '*');
    } else {
        window.location.href = '/bennyshub/index.html';
    }
}

function openShowNSoundEditor() {
    window.open('editor.html', '_blank', 'noopener');
}

// Shown before leaving the switch-accessible game for a mouse-driven tool.
const EDITOR_WARN = [
    { label: 'Cancel', value: 'editor-cancel' },
    { label: 'Open Wheel Editor', value: 'editor-go' }
];
const wheelWarning = 'The Wheel Editor opens in a new window and needs a mouse and keyboard. Switch scanning stops there. You may need help to return to the game.';

function drawWheelWarning(scene, list, cancel) {
    // Anchor the warning to the real button positions in both orientations.
    const message = scene.add.text(W/2, list.startY - 24, wheelWarning, {
        fontSize:'22px', fontFamily:FONT_FUN, color:'#ffffff', align:'center',
        wordWrap:{width:Math.min(760, ShowView.width-44)}, lineSpacing:4,
        stroke:'#2b1a60', strokeThickness:4
    }).setOrigin(.5,1).setDepth(53);
    const back = e => {
        if (!['Escape','BrowserBack','Backspace'].includes(e.code)) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (!e.repeat) cancel();
    };
    function clear() {
        window.removeEventListener('keydown', back, true);
        scene.events.off('shutdown', clear);
        scene.clearEditorWarning = null;
        message.destroy();
    }
    scene.clearEditorWarning = clear;
    scene.events.once('shutdown', clear);
    window.addEventListener('keydown', back, true);
    const ticket = window.NarbeVoiceManager ? NarbeVoiceManager.speak(wheelWarning,{force:true}) :
        scene.audio.speak(wheelWarning, true);
    window.NarbeChoiceScanAdapter?.holdForSpeech(ticket, wheelWarning);
}

// ═══════════════════════════════════════════════════════════════════════════════
// Settings
//
// One definition, two surfaces: the Settings screen off the main menu and the
// Settings page of the pause menu. Laid out in TWO COLUMNS — a single column of
// eight toggles is a long scan for a switch user and looks like a wall of text.
// ═══════════════════════════════════════════════════════════════════════════════

const SETTINGS_LAYOUT = {
    columns: 2, itemW: 405, itemH: 62, gap: 15, fontSize: '23px'
};

function settingsOptions(audio) {
    const sm = window.NarbeScanManager;
    const vm = window.NarbeVoiceManager;
    const a = audio.settings;
    const ttsOn = vm && vm.getSettings ? vm.getSettings().ttsEnabled !== false : true;
    return [
        ...ShowStage.options(),
        { label: `Auto Scan: ${sm && sm.getSettings().autoScan ? 'On' : 'Off'}`, value: 'autoscan' },
        { label: `Scan Speed: ${sm ? (sm.getScanInterval() / 1000) + 's' : 'n/a'}`, value: 'speed' },
        { label: `Panel Sounds: ${a.panelEnabled ? 'On' : 'Off'}`, value: 'panelsound' },
        { label: `Game Sounds: ${a.soundEnabled ? 'On' : 'Off'}`, value: 'sfx' },
        { label: `Speak Name: ${a.speakOnLand ? 'On' : 'Off'}`, value: 'speak' },
        { label: `Speech: ${ttsOn ? 'On' : 'Off'}`, value: 'tts' },
        { label: 'How to Play', value: 'help' },
        { label: 'Make a Wheel', value: 'editor',
          speakText: 'Make a wheel. Opens the editor, which needs a mouse.' },
        { label: '← Back', value: 'back', speakText: 'Back' }
    ];
}

/**
 * Apply a settings choice.
 * @returns {'refresh'|'back'|null} what the caller should do next
 */
function applySetting(value, audio, list) {
    const sm = window.NarbeScanManager;
    const vm = window.NarbeVoiceManager;
    switch (value) {
        case 'motion':
        case 'contrast':
            ShowStage.cycle(value); return 'refresh';
        case 'autoscan':
            if (sm?.toggleAutoScan({list, index:list.index})) return null;
            return 'refresh';
        case 'speed':
            if (sm) sm.cycleScanSpeed();
            return 'refresh';
        case 'panelsound': audio.togglePanelSound(); return 'refresh';
        case 'sfx':        audio.toggleSound();      return 'refresh';
        case 'speak':      audio.toggleSpeakOnLand(); return 'refresh';
        case 'tts':
            if (vm && vm.updateSettings && vm.getSettings) {
                vm.updateSettings({ ttsEnabled: vm.getSettings().ttsEnabled === false });
            }
            return 'refresh';
        case 'help':       audio.speak(wheelHelp(), true); return null;
        // The caller owns the confirm dialog, because each surface shows it
        // differently (own scene vs a page of the pause menu).
        case 'editor':     return 'editor';
        case 'back':       return 'back';
    }
    return null;
}

/**
 * Help, as in every hub game: "I need help" on the speaker chosen in Hub
 * Settings (Speaker Mode), otherwise in the hub voice, even with Speech off.
 * The pause menu stays open.
 */
function callForHelp(audio) {
    const say = () => {
        const vm = window.NarbeVoiceManager;
        if (vm && vm.speak) return vm.speak('I need help', { force: true });
        audio.speak('I need help', true);
        return null;
    };
    return window.NarbeCommunicationSpeech ? window.NarbeCommunicationSpeech.help(say) : say();
}

/** Fisher-Yates, in place. Used to randomize the category carousel's picture
 *  order (and re-randomize it, since a fresh shuffle happens every time the
 *  scene is (re)created). */
function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

/** Stable texture key for an image URL, so switching categories reuses textures. */
function textureKeyFor(url) {
    let h = 0;
    for (let i = 0; i < url.length; i++) {
        h = ((h << 5) - h + url.charCodeAt(i)) | 0;
    }
    return 'ss_img_' + (h >>> 0).toString(36);
}

/**
 * Build a cleanly downscaled copy of a texture.
 *
 * Contributor art is typically 512–1024px and lands on the wheel at 37–79px.
 * Handing the GPU a 1024px texture for a 37px quad gives you shimmering,
 * aliased edges — the classic "low res" look, caused by too MUCH source detail
 * rather than too little. WebGL1 cannot mipmap non-power-of-two textures, and
 * user art is never conveniently 512x512, so we resample on the CPU instead.
 *
 * Halving repeatedly before the final draw matters: a single 1024->111 canvas
 * downscale point-samples and drops detail, whereas successive halving averages
 * every source pixel in.
 *
 * @returns {string} key of the resampled texture (or the original if it was
 *                   already an appropriate size)
 */
function resampleTexture(scene, key, targetPx) {
    if (!scene.textures.exists(key)) return key;
    const src = scene.textures.get(key).getSourceImage();
    if (!src || !src.width || !src.height) return key;

    const longest = Math.max(src.width, src.height);
    if (longest <= targetPx * 1.5) return key;   // already close enough

    const outKey = key + '_r' + targetPx;
    if (scene.textures.exists(outKey)) return outKey;

    const scale = targetPx / longest;
    const outW = Math.max(1, Math.round(src.width * scale));
    const outH = Math.max(1, Math.round(src.height * scale));

    // Step down by halves until one more halving would undershoot the target.
    let curW = src.width, curH = src.height;
    let cur = src;
    const step = document.createElement('canvas');
    const sctx = step.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';

    while (curW / 2 > outW && curH / 2 > outH) {
        const nw = Math.max(1, Math.floor(curW / 2));
        const nh = Math.max(1, Math.floor(curH / 2));
        const tmp = document.createElement('canvas');
        tmp.width = nw; tmp.height = nh;
        const tctx = tmp.getContext('2d');
        tctx.imageSmoothingEnabled = true;
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(cur, 0, 0, nw, nh);
        cur = tmp; curW = nw; curH = nh;
    }

    const tex = scene.textures.createCanvas(outKey, outW, outH);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(cur, 0, 0, outW, outH);
    tex.refresh();
    return outKey;
}

/** SVGs without intrinsic dimensions display in <img>, but fail WebGL upload.
 * Rasterize vectors at reveal resolution before handing them to Phaser. This
 * also covers embedded SVGs from the editor, preserving aspect and alpha.
 */
function isSvgImage(url) {
    return /\.svg(?:[?#]|$)/i.test(url) || /^data:image\/svg\+xml[;,]/i.test(url);
}

/** Decode SVGs and data URIs outside Phaser's ordinary bitmap file loader. */
function addDecodedTexture(scene, key, url) {
    return new Promise((resolve) => {
        if (scene.textures.exists(key)) { resolve(true); return; }
        const im = new Image();
        if (!url.startsWith('data:')) im.crossOrigin = 'anonymous';
        im.onload = () => {
            try {
                if (isSvgImage(url)) {
                    const canvas = document.createElement('canvas');
                    // Every category is previewed. Decode only enough for a full-size card.
                    const size = Math.min(1024, Math.max(512, 256 * (window.__GAME_ZOOM || 1)));
                    const scale = size / Math.max(im.width, im.height);
                    canvas.width = Math.max(1, Math.round(im.width * scale));
                    canvas.height = Math.max(1, Math.round(im.height * scale));
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
                    scene.textures.addCanvas(key, canvas);
                } else {
                    scene.textures.addImage(key, im);
                }
                resolve(true);
            } catch (e) {
                console.warn('[ShownSound] Could not add texture', key, e);
                resolve(false);
            }
        };
        im.onerror = () => resolve(false);
        im.src = url;
    });
}

/** Run the normal Phaser loader for the http/relative files in the queue. */
function loadViaLoader(scene, queue) {
    return new Promise((resolve) => {
        if (!queue.length) { resolve(); return; }

        const onError = (file) => {
            const hit = queue.find(q => q.key === file.key);
            if (hit) {
                console.warn('[ShownSound] Image failed to load:', hit.url);
                hit.ok = false;
            }
        };
        scene.load.on('loaderror', onError);
        scene.load.once('complete', () => {
            scene.load.off('loaderror', onError);
            resolve();
        });
        queue.forEach(q => scene.load.image(q.key, q.url));
        scene.load.start();
    });
}

/**
 * Load every panel image for a category, then call done().
 *
 * Phaser wants textures preloaded by key, but our images are discovered at
 * runtime from user-authored packs, so we drive the loader manually. Failures
 * are non-fatal: the panel falls back to its title text on the wheel.
 */
function loadPanelImages(scene, panels, done) {
    const fileQueue = [];
    const dataJobs = [];

    panels.forEach(panel => {
        panel._textureKey = null;
        if (!panel.image) return;
        const key = textureKeyFor(panel.image);
        if (scene.textures.exists(key)) { panel._textureKey = key; return; }

        if (panel.image.startsWith('data:') || isSvgImage(panel.image)) {
            dataJobs.push(
                addDecodedTexture(scene, key, panel.image)
                    .then(ok => { panel._textureKey = ok ? key : null; })
            );
        } else {
            const entry = { key, url: panel.image, panel, ok: true };
            fileQueue.push(entry);
        }
    });

    Promise.all(dataJobs)
        .then(() => loadViaLoader(scene, fileQueue))
        .then(() => {
            // A file can "load" but be unusable if the server returned HTML.
            fileQueue.forEach(q => {
                q.panel._textureKey = (q.ok && scene.textures.exists(q.key)) ? q.key : null;
            });
            done();
        })
        .catch(err => {
            console.warn('[ShownSound] Image loading failed', err);
            done();   // never leave the scene stuck on "Loading pictures…"
        });
}

/** Shared page furniture: background wash + a title strip. */
function paintBackdrop(scene, titleText, subText) {
    scene.cameras.main.setBackgroundColor(THEME.BG);

    ShowStage.background(scene);
    for (const previous of scene.headerParts || []) previous.destroy();
    const g = scene.add.graphics().setY(ShowView.top).setDepth(0);
    scene.headerParts=[g];
    g.fillStyle(0x2a1f63, 1);
    g.fillRect(0, 0, W, HEADER_H - 4);
    g.fillStyle(0xffffff, 0.06);
    g.fillRect(0, 0, W, 28);
    g.lineStyle(4, THEME.RIM, 0.85);
    g.lineBetween(0, HEADER_H - 4, W, HEADER_H - 4);
    g.lineStyle(2, cssToHex('#ff8fab'), 0.7);
    g.lineBetween(0, HEADER_H, W, HEADER_H);

    const heading=scene.add.text(W / 2, ShowView.top+24, titleText, {
        fontSize: '30px', fontFamily: FONT_FUN, fontStyle: 'bold',
        color: THEME.TITLE, stroke: '#2b1a60', strokeThickness: 7
    }).setOrigin(0.5).setDepth(1);

    heading.setScale(Math.min(1,(ShowView.width-25)/heading.width));
    scene.headerParts.push(heading);
    if (subText) {
        // Bold to match the title: the rounded faces in FONT_FUN only ship a
        // bold weight, so a regular-weight run falls through to a different
        // face entirely and the two lines stop looking related.
        const sub=scene.add.text(W / 2, ShowView.top+49, subText, {
            fontSize: ShowView.tall?'19px':'15px', fontFamily: FONT_FUN, fontStyle: 'bold', color: '#cfc3ff'
        }).setOrigin(0.5).setDepth(1);
        sub.setScale(Math.min(1,(ShowView.width-25)/sub.width));
        scene.headerParts.push(sub);
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// BootScene — load the packs before anything else needs them.
// ═══════════════════════════════════════════════════════════════════════════════
class BootScene extends Phaser.Scene {
    constructor() { super({ key: 'BootScene' }); }

    create() {
        setupCamera(this);
        this.cameras.main.setBackgroundColor(THEME.BG);
        const msg = this.add.text(W / 2, H / 2, 'Loading…', {
            fontSize: '28px', fontFamily: 'Arial', color: '#ffffff'
        }).setOrigin(0.5);

        window.__ssAudio = window.__ssAudio || new AudioSystem();

        Promise.all([
            ShownSoundPacks.load(),
            document.fonts.load('bold 24px "Atkinson Hyperlegible"').catch(()=>{}),
            document.fonts.load('bold 80px "Baloo 2"').catch(()=>{})
        ]).then(([cats]) => {
            if (!cats.length) {
                msg.setText(
                    'No categories found.\n\n' +
                    'Open editor.html to build one, or drop a pack folder\n' +
                    'into packs/ and add it to assetManifest.json.'
                ).setFontSize(22).setAlign('center').setLineSpacing(8);

                const errs = ShownSoundPacks.getErrors();
                if (errs.length) {
                    this.add.text(W / 2, H - 60, errs.slice(0, 3).join('\n'), {
                        fontSize: '13px', fontFamily: 'monospace', color: '#ff8a8a',
                        align: 'center'
                    }).setOrigin(0.5);
                }
                return;
            }
            this.scene.start('TitleScene');
        });
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// TitleScene
// ═══════════════════════════════════════════════════════════════════════════════
class TitleScene extends Phaser.Scene {
    constructor() { super({ key: 'TitleScene' }); }

    create(data = {}) {
        setupCamera(this);
        this.audio = window.__ssAudio;
        this.cameras.main.setBackgroundColor(THEME.BG);

        ShowStage.drawCover(this);
        this.list = new FunScanList(this, {
            x: 255, y: 379, itemW: 354, itemH: 66, gap: 16,
            fontSize: '30px', fontFamily: FONT_FUN,
            audio: this.audio,
            options: [
                { label: 'Play', value: 'play' },
                { label: 'Settings', value: 'settings' },
                { label: 'Exit Game', value: 'exit',
                  speakText: 'Exit game. Goes back to the hub.' }
            ],
            onSelect: (opt) => {
                if (opt.value === 'play') this.scene.start('CategoryScene');
                else if (opt.value === 'settings') this.scene.start('SettingsScene');
                else if (opt.value === 'exit') exitToHub();
            }
        });

        if (data.restoreIndex >= 0) {
            this.list.index=data.restoreIndex;
            this.list._draw();
        }
        this.input_ = new ScanInput(this, {
            forward:  () => this.list.next(false),
            backward: () => this.list.prev(false),
            select:   () => this.list.select()
        });
    }

}


// ═══════════════════════════════════════════════════════════════════════════════
// SettingsScene — reached from the main menu, like the other hub games.
// ═══════════════════════════════════════════════════════════════════════════════
class SettingsScene extends Phaser.Scene {
    constructor() { super({ key: 'SettingsScene' }); }

    create(data = {}) {
        setupCamera(this);
        this.audio = window.__ssAudio;
        paintBackdrop(this, 'Settings', wheelHint());
        this.build();

        if (data.restoreIndex >= 0) {
            this.list.index=data.restoreIndex;
            this.list._draw();
        }
        this.input_ = new ScanInput(this, {
            forward:  () => this.list.next(false),
            backward: () => this.list.prev(false),
            select:   () => this.list.select(),
            escape:   () => this.scene.start('TitleScene')
        });
    }

    build(keepIndex) {
        if (keepIndex) ShowStage.background(this);
        const idx = keepIndex && this.list ? this.list.index : -1;
        if (this.list) this.list.destroy();

        this.list = new FunScanList(this, Object.assign({
            x: W / 2, y: 320,
            audio: this.audio,
            fontFamily: FONT_FUN,
            options: settingsOptions(this.audio),
            onSelect: (opt) => {
                const r = applySetting(opt.value, this.audio, this.list);
                if (r === 'back') { this.scene.start('TitleScene'); return; }
                if (r === 'editor') { this.showEditorWarning(); return; }
                if (r === 'refresh') this.build(true);
            }
        }, SETTINGS_LAYOUT));

        if (idx >= 0) { this.list.index = idx; this.list._draw(); }
    }

    /** Two-option confirm before handing over to a mouse-driven tool. */
    showEditorWarning() {
        const restoreIndex = this.list.index;
        const back = () => {
            this.clearEditorWarning?.();
            this.scene.restart({restoreIndex});
        };
        this.list.destroy();
        this.list = new FunScanList(this, {
            x: W / 2, y: 380, itemW: 430, itemH: 58, gap: 14,
            fontSize: '24px', fontFamily: FONT_FUN,
            audio: this.audio,
            options: EDITOR_WARN,
            onSelect: (o) => {
                if (o.value === 'editor-go') openShowNSoundEditor();
                back();
            }
        });
        drawWheelWarning(this, this.list, back);
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// CategoryScene
// ═══════════════════════════════════════════════════════════════════════════════
/**
 * A carousel: one focused card per category (plus a trailing "Back" slide),
 * sliding through ALL of that category's own pictures — shuffled, so it's not
 * the same handful every visit — while parked on it, with an occasional
 * chance to play one of their sounds as a preview.
 *
 * Deliberately NOT built on ScanList/FunScanList — those manage a GRID of
 * always-visible items, and there is nothing to lay out here, just one big
 * focused slide at a time — but the input contract is identical on purpose:
 * SPACE tap = next, SPACE held = previous, ENTER = choose, same as every
 * other scan-driven menu in this game, including respecting the shared
 * Auto Scan setting (see ScanList._startTimer in ui.js, mirrored below).
 */
class CategoryScene extends Phaser.Scene {
    constructor() { super({ key: 'CategoryScene' }); }

    create(data = {}) {
        setupCamera(this);
        this.audio = window.__ssAudio;
        const cats = ShownSoundPacks.getCategories();

        paintBackdrop(this, 'Pick a Category', wheelHint());

        this.choice = null;
        this.entries = cats.map((c, i) => ({
            kind: 'category',
            category: c,
            categoryIndex: i,
            frames: this.pickFrames(c)
        }));
        this.entries.push({ kind: 'back' });

        this.index = -1;   // nothing highlighted until the first Space (or Auto Scan tick)
        this.frameIndex = 0;
        this.frameObj = null;
        this.slideTimer = null;
        this.autoScanTimer = null;
        this.previewAudio = null;
        this.lastPreviewAt = 0;

        const {tall,width,height,top,bottom}=ShowView;
        const cardW = tall?Math.min(530,width-56):518;
        const cardH = tall?Math.min(height-352,540):390;
        const cardX = W / 2 - cardW / 2, cardY = tall?H/2-cardH/2-38:105;
        this._card = { x: cardX, y: cardY, w: cardW, h: cardH };

        this.card = this.add.graphics().setDepth(2);

        // The sliding picture strip is clipped to the card's own rounded-rect
        // bounds, so a frame sliding in/out never spills past its edges.
        const clipG = this.add.graphics().setVisible(false);
        clipG.fillRoundedRect(cardX, cardY, cardW, cardH, 20);
        this.frameContainer = this.add.container(0, 0).setDepth(3);
        this.frameContainer.setMask(clipG.createGeometryMask());

        // Title + picture count are a caption overlaid on the card itself —
        // a translucent strip across the bottom of the picture, not floating
        // text underneath it.
        const capH = 76;
        this.captionBg = this.add.graphics().setDepth(4);
        this.captionBg.fillStyle(0x000000, 0.55);
        this.captionBg.fillRect(cardX, cardY + cardH - capH, cardW, capH);
        this.nameTxt = this.add.text(W / 2, cardY + cardH - capH + 24, '', {
            fontSize: '26px', fontFamily: FONT_FUN, fontStyle: 'bold', color: '#ffffff',
            stroke: '#000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(5);
        this.countTxt = this.add.text(W / 2, cardY + cardH - capH + 54, '', {
            fontSize: tall?'20px':'15px', fontFamily: FONT_FUN, color: '#e8e2ff'
        }).setOrigin(0.5).setDepth(5);

        const arrowY = tall?cardY+cardH+86:cardY+cardH/2;
        const arrowDX = tall?cardW/2-53:cardW/2+55;
        this.leftBtn = this._arrow(W/2-arrowDX, arrowY, '◀', () => this.cycle(-1));
        this.rightBtn = this._arrow(W/2+arrowDX, arrowY, '▶', () => this.cycle(1));
        if (tall) {
            this.add.text(W/2,cardY-(cardY-top-65)/2,'Tap the picture to choose',{
                fontSize:'25px',fontFamily:FONT_FUN,fontStyle:'bold',color:'#fff1a8'
            }).setOrigin(.5).setDepth(4);
            this.backButton=this.add.rectangle(W/2,arrowY,176,76,0x41397c)
                .setStrokeStyle(3,0x989bda).setDepth(5).setInteractive({useHandCursor:true})
                .on('pointerdown',()=>this.leaveScene('TitleScene'));
            this.add.text(W/2,arrowY,'Back',{fontSize:'27px',fontFamily:FONT_FUN,fontStyle:'bold',color:'#fff'}).setOrigin(.5).setDepth(6);
        }

        // Tap the card itself to choose it — the mouse/touch equivalent of
        // Enter, mirroring "tap the wheel to spin" on the next screen.
        this.add.zone(cardX + cardW / 2, cardY + cardH / 2, cardW, cardH)
            .setOrigin(0.5).setDepth(3.5).setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                // A manual tap on the resting card first highlights the preview.
                if (this.index<0) this.cycle(1);
                else this.selectCurrent();
            });

        this.add.text(W / 2, tall?bottom-45:H-22,
            (tall ? 'Use the arrows to browse\n' : '') + wheelHint(), {
                fontSize: tall?'20px':'15px', fontFamily: FONT_FUN, color: '#cfc3ff',align:'center'
            }).setOrigin(0.5).setDepth(4);

        this.preloadFrames(() => {
            if (!this.scene.isActive()) return;
            // Arrive on an empty card: no category is highlighted yet, so only
            // the screen title is spoken. (If the player already moved while
            // the pictures loaded, redraw that slide with its pictures.)
            if (this.index >= 0) this.showEntry(this.index, true);
            else {
                this.drawCardShell();
                this.audio.speak('Pick a category', true);
            }
            this._startAutoScanTimer();
            if (data.restoreIndex >= 0) {
                const row=this.entries[data.restoreIndex];
                if (row) this.choice.align(row.kind==='back'?'back':row.category.key);
            }
        });

        this.input_ = new ScanInput(this, {
            forward:  () => this.cycle(1),
            backward: () => this.cycle(-1),
            select:   () => this.selectCurrent(),
            escape:   () => this.leaveScene('TitleScene')
        });
    }

    /** ALL of a category's own panels (that have a picture or emoji), in a
     *  freshly shuffled order — every visit to this screen re-shuffles, since
     *  a new scene instance (and so a new shuffle) is created each time. */
    pickFrames(category) {
        const panels = (category.panels || []).filter(p => p.image || p.emoji);
        return shuffleArray(panels.slice());
    }

    /** Load every image-bearing frame across every category up front, so
     *  cycling the carousel never pops or stalls mid-scan. */
    preloadFrames(done) {
        const allPanels = [];
        this.entries.forEach(e => { if (e.kind === 'category') allPanels.push(...e.frames); });
        if (!allPanels.length) { done(); return; }
        loadPanelImages(this, allPanels, done);
    }

    _arrow(x, y, glyph, onClick) {
        const c = this.add.container(x, y).setDepth(5);
        const bg = this.add.circle(0, 0, ShowView.tall?45:28, THEME.HUB).setStrokeStyle(2, THEME.RIM, 0.8);
        const t = this.add.text(0, 0, glyph, { fontSize: ShowView.tall?'32px':'26px', fontFamily: FONT_FUN, color: '#ffe27a' }).setOrigin(0.5);
        c.add([bg, t]);
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerdown', onClick);
        bg.on('pointerover', () => bg.setFillStyle(0x3a2e80));
        bg.on('pointerout', () => bg.setFillStyle(THEME.HUB));
        return c;
    }

    // ─── Auto Scan (mirrors ScanList._startTimer in ui.js) ──────────────────
    // A carousel with one focused slide has no grid for ScanList to drive, so
    // this is reimplemented rather than shared — but the CONTRACT (respect
    // the live Auto Scan setting and interval, reset on manual advance) must
    // match every other menu exactly, or this screen alone stops responding
    // to a setting Ben already relies on elsewhere.
    _startAutoScanTimer() {
        if(!this.choice){
            const host=document.createElement('div');Object.assign(host.style,{position:'fixed',right:'8px',top:'8px',minBlockSize:'0',pointerEvents:'none',zIndex:'900'});document.body.append(host);
            const badge=NarbeScanStatusBadge.create({host});let status='';
            this.choice=NarbeChoiceScanAdapter.create({holdThreshold:3000,stateHost:host,speak:text=>NarbeVoiceManager.speak(text),
                badge:{update(value,c){status=value;badge.update(value,{state:c.state});},destroy(){badge.destroy();host.remove();}},
                onHighlight:(item,state)=>{const changed=this.index!==state.index;this.index=state.index;
                    if(changed&&item)this.showEntry(this.index,false,1);
                    else if(!item){
                        this.stopSlideTimer();
                        this.stopPreviewAudio();
                        this.showFrame(this.entries.find(e=>e.frames?.length)?.frames[0]||null,true);
                        this.nameTxt.setText('Choose a category');
                        this.countTxt.setText((this.entries.length-1)+' available');
                    }
                    this.drawCardShell();
                    if(item){this.nameTxt.setText((item.source.kind==='back'?'← Back to Main Menu':item.source.category.name));}
                    this.nameTxt.setScale(Math.min(1,(this._card.w-18)/Math.max(1,this.nameTxt.width)));
                    if(status==='Paused'){const r=this._card,g=this.card;g.lineStyle(4,0xffffff,1);g.fillStyle(0xffffff,1);for(let x=r.x;x<=r.x+r.w;x+=8){g.fillCircle(x,r.y,2);g.fillCircle(x,r.y+r.h,2);}for(let y=r.y;y<=r.y+r.h;y+=8){g.fillCircle(r.x,y,2);g.fillCircle(r.x+r.w,y,2);}}
                },onSelect:()=>this.selectCurrent(true)});
            this.choiceHost=host;this.__stationaryChoice={active:true,scene:this,_choice:{adapter:this.choice}};
            this.events.once('shutdown',()=>{this.__stationaryChoice.active=false;this.choice.dispose();this.choice=null;});
        }
        this.choice.sync({key:'categories',statusHost:this.choiceHost,items:this.entries.map(e=>({
            id:e.kind==='back'?'back':e.category.key,
            label:e.kind==='back'?'Back to main menu':e.category.name+'. '+ShownSoundPacks.playCount(e.category)+' pictures.',
            source:e
        }))});
    }

    _stopAutoScanTimer() {
        this.choice?.sync(null);
        if (this.autoScanTimer) { this.autoScanTimer.remove(); this.autoScanTimer = null; }
    }

    // ─── Carousel ─────────────────────────────────────────────────────────

    cycle(dir, fromTimer) {
        if(this.choice?.active){this.choice.step(dir);return;}
        const n = this.entries.length;
        // From nothing highlighted: forward lands on the first slide, back on the last.
        this.index = this.index < 0 ? (dir > 0 ? 0 : n - 1) : (this.index + dir + n) % n;
        this.showEntry(this.index, false, dir);
        this.audio.play('scan');
        if (!fromTimer) this._startAutoScanTimer(); // reset interval on a manual move
    }

    showEntry(i, immediate, dir) {
        this.stopSlideTimer();
        this.stopPreviewAudio();
        const entry = this.entries[i];
        this.drawCardShell();

        if (entry.kind === 'back') {
            this.showFrame(null, immediate, dir);
            this.nameTxt.setText('← Back to Main Menu');
            this.countTxt.setText('');
            if(!this.choice)this.audio.speak('Back to main menu', true);
            return;
        }

        this.frameIndex = 0;
        const n = ShownSoundPacks.playCount(entry.category);
        this.nameTxt.setText(entry.category.name);
        this.countTxt.setText(`${n} picture${n === 1 ? '' : 's'}`);
        if(!this.choice)this.audio.speak(`${entry.category.name}. ${n} picture${n === 1 ? '' : 's'}.`, true);
        this.showFrame(entry.frames[0] || null, immediate, dir);
        this.startSlideTimer(entry);
    }

    /** While parked on a category with more than one picture, slide through
     *  them one at a time and, occasionally (never overlapping, never more
     *  often than SOUND_COOLDOWN_MS apart), play one's sound. */
    startSlideTimer(entry) {
        if (entry.frames.length <= 1 || ShowStage.reduced()) return;
        this.slideTimer = this.time.addEvent({
            delay: CAROUSEL.SLIDE_MS,
            loop: true,
            callback: () => {
                this.frameIndex = (this.frameIndex + 1) % entry.frames.length;
                const panel = entry.frames[this.frameIndex];
                this.showFrame(panel, false, 1);
                const cooledDown = (this.time.now - this.lastPreviewAt) >= CAROUSEL.SOUND_COOLDOWN_MS;
                if (cooledDown && panel.sounds && panel.sounds.length && Math.random() < CAROUSEL.SOUND_CHANCE) {
                    this.playPreviewSound(panel);
                }
            }
        });
    }

    stopSlideTimer() {
        if (this.slideTimer) { this.slideTimer.remove(); this.slideTimer = null; }
    }

    /** Slide the card's picture strip to a new panel (or the back glyph if
     *  panel is null) — one image after another, tightly packed, rather than
     *  crossfading in place. `dir` is which way it travels: +1 (next/forward)
     *  slides everything leftward, -1 (previous/back) slides it rightward.
     *  Handles a real image and an emoji-only panel the same way, since either
     *  can appear among a category's shuffled frames. */
    showFrame(panel, immediate, dir) {
        dir = dir || 1;
        const b = this._card;
        const cx = b.x + b.w / 2, cy = b.y + (b.h-76) / 2;
        const old = this.frameObj;
        const next = this.makeFrameObject(panel, cx, cy, b);
        this.frameContainer.add(next);
        this.frameObj = next;

        if (immediate || ShowStage.reduced()) {
            if (old) old.destroy();
            next.x = cx;
            return;
        }

        const travel = b.w;
        next.x = cx + dir * travel;
        this.tweens.add({ targets: next, x: cx, duration: CAROUSEL.TRANSITION_MS, ease: 'Cubic.easeOut' });
        if (old) {
            this.tweens.add({
                targets: old, x: old.x - dir * travel, duration: CAROUSEL.TRANSITION_MS, ease: 'Cubic.easeOut',
                onComplete: () => old.destroy()
            });
        }
    }

    /** Build the display object for one card frame — an image, an emoji, a
     *  plain title fallback, or the back-slide's home glyph. */
    makeFrameObject(panel, cx, cy, b) {
        if (!panel) {
            return this.add.text(cx, cy, '🏠', { fontSize: CAROUSEL.EMOJI_SIZE + 'px' }).setOrigin(0.5);
        }
        if (panel._textureKey) {
            const img = this.add.image(cx, cy, panel._textureKey);
            const maxDim = Math.min(b.w, b.h) * 0.74;
            img.setScale(maxDim / Math.max(img.width, img.height));
            return img;
        }
        if (panel.emoji) {
            return this.add.text(cx, cy, panel.emoji, { fontSize: CAROUSEL.EMOJI_SIZE + 'px' }).setOrigin(0.5);
        }
        return this.add.text(cx, cy, panel.title || '', {
            fontSize: '26px', fontFamily: FONT_FUN, fontStyle: 'bold', color: '#fff',
            wordWrap: { width: b.w * 0.8 }, align: 'center'
        }).setOrigin(0.5);
    }

    drawCardShell() {
        const b = this._card;
        this.card.clear();
        this.card.fillStyle(ShowStage.view.contrast ? 0x000000 : 0x253571, 1);
        this.card.fillRoundedRect(b.x, b.y, b.w, b.h, 20);
        this.card.lineStyle(this.index===-1?2:7, this.index===-1?0xffffff:THEME.RIM, 1);
        this.card.strokeRoundedRect(b.x, b.y, b.w, b.h, 20);
    }

    /** A quiet, name-agnostic sound preview — deliberately NOT `audio.playPanel`,
     *  which also speaks the panel's name on completion; that would talk over
     *  the category name already announced and can arrive after the user has
     *  moved on. Always stops any still-playing preview first (so two never
     *  overlap) and stamps `lastPreviewAt` so the NEXT one waits out the
     *  cooldown too, even across a manual category switch. Silently does
     *  nothing if the panel has no sound to offer. */
    playPreviewSound(panel) {
        if (!this.audio.settings.panelEnabled) return;
        const sounds = panel.sounds || [];
        if (!sounds.length) return;
        this.stopPreviewAudio();
        try {
            const idx = Math.floor(Math.random() * sounds.length);
            this.previewAudio = new Audio(sounds[idx]);
            // under the TTS voice (2026-12-08): was 0.85
            this.previewAudio.volume = SNS_PANEL_VOLUME * 0.85;
            this.previewAudio.play().catch(() => {});
            this.lastPreviewAt = this.time.now;
        } catch (e) { /* ignore */ }
    }

    stopPreviewAudio() {
        if (this.previewAudio) {
            try { this.previewAudio.pause(); } catch (e) { /* ignore */ }
            this.previewAudio = null;
        }
    }

    selectCurrent(fromChoice=false) {
        if(this.choice?.active&&!fromChoice){this.choice.select();return;}
        const entry = this.entries[this.index];
        if (!entry) return;   // nothing highlighted yet — Enter does nothing
        if (entry.kind === 'back') { this.leaveScene('TitleScene'); return; }
        this.leaveScene('WheelScene', { categoryIndex: entry.categoryIndex });
    }

    leaveScene(key, data) {
        this.stopSlideTimer();
        this._stopAutoScanTimer();
        this.stopPreviewAudio();
        this.audio.stopSpeech();
        this.scene.start(key, data);
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// WheelScene — the game.
//
// State machine: 'loading' -> 'idle' -> 'spinning' -> 'revealed' -> 'idle'
// A press in 'revealed' dismisses the result. A separate press chooses Spin.
// ═══════════════════════════════════════════════════════════════════════════════
class WheelScene extends Phaser.Scene {
    constructor() { super({ key: 'WheelScene' }); }

    init(data) {
        this.categoryIndex = data.categoryIndex || 0;
        this.state_ = 'loading';
        this.lastPanel = null;
        this.paused = false;
    }

    create() {
        setupCamera(this);
        this.audio = window.__ssAudio;
        this.category = ShownSoundPacks.getCategories()[this.categoryIndex];

        // Defensive: a stale or out-of-range index would otherwise throw inside
        // panelsForPlay and leave the scene wedged on "Loading pictures…" with
        // nothing on screen and no way back.
        if (!this.category) {
            console.warn('[ShownSound] No category at index', this.categoryIndex);
            this.cameras.main.setBackgroundColor(THEME.BG);
            this.add.text(W / 2, H / 2, 'That category is no longer available.', {
                fontSize: '24px', fontFamily: 'Arial', color: '#ffffff'
            }).setOrigin(0.5);
            this.time.delayedCall(1200, () => this.scene.start('CategoryScene'));
            return;
        }

        this.panels = ShownSoundPacks.panelsForPlay(this.category);

        paintBackdrop(this, this.category.name, this.category.packTitle==='Demo'?'Show n Sound':this.category.packTitle);
        this.cameras.main.setBackgroundColor(THEME.BG);

        // Shares the button row's slot: shown only while the buttons are hidden
        // (loading, and during a reveal), so the two never collide.
        this.hint = this.add.text(W / 2, ShowView.controlY, 'Loading pictures…', {
            fontSize: '22px', fontFamily: 'Arial', fontStyle: 'bold', color: '#c9c2e8'
        }).setOrigin(0.5).setDepth(30);



        this.spinPrompt = this.add.text(W/2,0,'Tap the wheel or choose Spin',{
            fontFamily: FONT_FUN, fontSize:'26px',fontStyle:'bold',color:'#fff3bd',
            stroke:'#241448',strokeThickness:4
        }).setOrigin(.5).setDepth(10).setVisible(false);
        this.reveal = new Reveal(this);
        this.party = new Party(this);
        this.buildButtons();
        this.setButtonsVisible(false);   // nothing scannable until the wheel exists

        this.input_ = new ScanInput(this, {
            forward:  () => this.onForward(),
            backward: () => this.onBackward(),
            select:   () => this.onSelect(),
            escape:   () => this.togglePause()
        });

        const releaseAction = window.NarbeSwitchInput?.registerLiveAction?.(
            () => !this.paused && ['spinning', 'revealed'].includes(this.state_) ? this.state_ : null,
            code => code === 'Space' ? this.onForward() : this.onSelect()
        );
        if (releaseAction) this.events.once('shutdown', releaseAction);

        // ── Mouse / touch ────────────────────────────────────────────────────
        // Everything reachable by switch is also reachable by tapping:
        //   on the wheel  — tap the wheel = Spin (the row handles its own taps)
        //   on a reveal   — tap ANYWHERE = back to the wheel, same as Enter or
        //                   the switch. There is deliberately no "tap to hear
        //                   it again" — if a panel has more than one sound,
        //                   spinning back onto it is how you hear a different
        //                   one, not replaying the same clip on tap.
        this.input.on('pointerdown', (p, targets) => {
            // A pointer that selected a button must not act on the scene it opened.
            if (targets?.length) return;
            if (this.paused || this.state_ === 'loading') return;
            if (this.state_ === 'spinning') { this.wheel?.requestEarlyStop(); return; }

            if (this.state_ === 'revealed') { this.dismissReveal(); return; }

            // worldX/worldY, not x/y: the camera is zoomed for supersampling, so
            // pointer.x is in canvas pixels while every layout value is in world
            // units. Using x/y here would misplace every hit test.
            const px = p.worldX, py = p.worldY;

            // Idle: only the wheel face spins. The Spin / Pause row sits
            // outside this radius and gets its taps from its own zones, so
            // nothing fights over the same click.
            const dx = px - WHEEL.CX, dy = py - WHEEL.CY;
            if (Math.sqrt(dx * dx + dy * dy) <= WHEEL.R + WHEEL.RIM) this.doSpin();
        });

        loadPanelImages(this, this.panels, () => {
            if (!this.scene.isActive()) return;

            // Give the wheel a texture sized for the sector it will occupy, at
            // the canvas's pixel density. The full-res original stays in
            // _textureKey for the reveal, which shows it many times larger.
            const ss = Phaser.Math.Clamp(Math.ceil(window.__GAME_ZOOM || 2), 2, 4);
            const targetPx = Math.ceil(WheelGeom.imageSize(this.panels.length, WHEEL.R) * ss);
            this.panels.forEach(p => {
                p._wheelTextureKey = p._textureKey
                    ? resampleTexture(this, p._textureKey, targetPx)
                    : null;
            });

            this.wheel = new Wheel(this, {
                x: WHEEL.CX, y: WHEEL.CY, radius: WHEEL.R,
                panels: this.panels,
                palette: this.category.palette,
                audio: this.audio,
                fill: !!this.category.fill,
                textureKeys: (i) => this.panels[i]._wheelTextureKey
            });
            this.state_ = 'idle';
            this.setHint('');
            if(this.paused) this._buttonsWereVisible=true;
            else {
                this.setButtonsVisible(true);
                this.audio.speak(`${this.category.name}. Choose Spin.`, true);
            }
        });
    }

    /** @param {string} text @param {string} [size] px, for longer messages */
    setHint(text, size) {
        if (!this.hint) return;
        this.hint.setFontSize(ShowView.tall?'25px':size || '22px');
        this.hint.setWordWrapWidth(ShowView.width-64).setAlign('center');
        this.hint.setText(text);
    }

    // ─── The scannable button row ────────────────────────────────────────────

    reflow() {
        paintBackdrop(this, this.category.name, this.category.packTitle==='Demo'?'Show n Sound':this.category.packTitle);
        const index=this.buttons.index, active=this.buttons.active;
        this.buttons.destroy();
        this.buildButtons();
        this.setButtonsVisible(active);
        if (index>=0 && active) {
            this.buttons.index=index;
            this.buttons._draw();
        }
        this.hint.setY(ShowView.controlY);
        this.setHint(this.hint.text, this.state_==='revealed'?'18px':'22px');
        if (this.paused) this.refreshPause();
    }

    buildButtons() {
        this.buttons = new FunScanList(this, {
            x: W / 2, y: BUTTONS.Y,
            columns: 2,
            itemW: BUTTONS.W, itemH: BUTTONS.H, gap: BUTTONS.GAP,
            fontSize: '22px',
            audio: this.audio,
            // Two stops only. New Game and Main Menu live in the pause menu,
            // so a stray select during play can't end the game.
            options: [
                { label: 'Spin',  value: 'spin',  speakText: 'Spin the wheel' },
                { label: 'Pause', value: 'pause', speakText: 'Pause' }
            ],
            onSelect: (opt) => {
                if (opt.value === 'spin') this.doSpin();
                else if (opt.value === 'pause') this.togglePause();
            }
        });
    }

    /**
     * Show or hide the row without destroying it, so the highlight stays where
     * the player left it. That is what makes repeat spins cost one Enter: after
     * a reveal is dismissed, "Spin" is still the highlighted button.
     *
     * Done from outside rather than by adding a method to ScanList — that class
     * is a verbatim port and must stay byte-identical (see ui.js header).
     */
    setButtonsVisible(v) {
        if (!this.buttons) return;
        this.spinPrompt.setY((ShowView.top + HEADER_H + WHEEL.CY - WHEEL.R - 50)/2)
            .setVisible(ShowView.tall && v);
        this.buttons.active = v;
        this.buttons.gfx.setVisible(v);
        this.buttons.labels.forEach(l => l.setVisible(v));
        this.buttons.zones.forEach(z => {
            if (v) z.setInteractive({ useHandCursor: true });
            else z.disableInteractive();
        });
    }

    // ─── Input ───────────────────────────────────────────────────────────────
    // Canonical hub scheme on the wheel screen: SPACE moves between the two
    // buttons, ENTER chooses. During a reveal the meaning changes — ENTER
    // replays the sound, SPACE goes back to the wheel.

    onForward() {
        if (this.paused) { this.pauseList.next(false); return; }
        if (this.state_ === 'loading' || this.state_ === 'spinning') return;
        if (this.state_ === 'revealed') { this.dismissReveal(); return; }
        this.buttons.next(false);
    }

    onBackward() {
        if (this.paused) { this.pauseList.prev(false); return; }
        if (this.state_ === 'loading' || this.state_ === 'spinning') return;
        if (this.state_ === 'revealed') { this.dismissReveal(); return; }
        this.buttons.prev(false);
    }

    onSelect() {
        if (this.paused) { this.pauseList.select(); return; }
        // Enter now returns to the wheel (same as Space) instead of replaying
        // the sound — with Auto Scan on, "hear it again" left no way to
        // actually get back to scanning, since nothing else was scannable
        // while revealed. This also means the very next press (Spin is still
        // highlighted) spins again, which is what someone relying entirely on
        // Auto Scan actually wants: press = advance.
        if (this.state_ === 'revealed') { this.dismissReveal(); return; }
        // Press-to-stop, always on: a press during the spin itself lands it
        // sooner. Never changes which panel wins — see Wheel.requestEarlyStop.
        // If nothing is pressed again, it lands on its own at the normal timing.
        if (this.state_ === 'spinning' && this.wheel) {
            this.wheel.requestEarlyStop();
            return;
        }
        if (this.state_ === 'idle') this.buttons.select();
    }

    /** Put the revealed panel away and hand the wheel back. Does not re-spin. */
    dismissReveal() {
        if (this.state_ !== 'revealed') return;
        this.reveal.hide();
        this.audio.stopPanel();
        this.audio.stopSpeech();
        if (this.wheel) this.wheel.setAlpha(1);
        this.state_ = 'idle';
        this.setHint('');
        this.setButtonsVisible(true);
    }

    // ─── Spin ────────────────────────────────────────────────────────────────

    doSpin() {
        if (!this.wheel || this.state_ !== 'idle') return;
        this.state_ = 'spinning';
        this.setHint(ShowStage.reduced()?'Choosing a picture…':'Tap or press ' + window.NarbeSwitchInput.label('select') + ' to stop the wheel');
        this.setButtonsVisible(false);
        this.audio.stopSpeech();

        const started = this.wheel.spin(this.category.spinMs, (index, panel) => {
            this.state_ = 'revealed';
            this.lastPanel = panel;
            this.audio.play('land');
            this.wheel.setAlpha(1);

            // Confetti fires from where the wheel actually stopped, so the
            // celebration reads as coming out of the winning wedge.
            const at = this.wheel.panelWorldPoint(index);
            if (!ShowStage.reduced() && !ShowStage.view.contrast) this.party.burst(at.x, at.y, 20);

            this.reveal.show(this.wheel, index, panel, () => {
                if (!this.paused) this.audio.playPanel(panel);
            });
            this.setHint('Tap or press ' + window.NarbeSwitchInput.label('select') + ' to return to the wheel', '18px');
        });

        if (!started) { this.state_ = 'idle'; this.setButtonsVisible(true); }
    }

    // ─── Pause menu ──────────────────────────────────────────────────────────

    togglePause() {
        if (this.paused) { this.closePause(); return; }
        if (this.state_ === 'spinning') return;   // don't interrupt a spin
        this.openPause();
    }

    openPause() {
        this.paused = true;
        this.pauseMode = 'menu';
        this.audio.stopPanel();
        this.audio.stopSpeech();
        // Park the wheel buttons so the two scan lists can't both take input.
        this._buttonsWereVisible = !!(this.buttons && this.buttons.active);
        this.setButtonsVisible(false);

        this.pauseDim = this.add.graphics().setDepth(50);
        this.pauseDim.fillStyle(0x070619, 0.97);
        this.pauseDim.fillRect(0, -300, W, H+600);

        this.pauseList = new FunScanList(this, Object.assign({
            x: W / 2, y: H / 2,
            audio: this.audio,
            fontFamily: FONT_FUN,
            options: this.pauseOptions(),
            onSelect: (opt) => this.onPauseSelect(opt)
        }, this.pauseLayout()));
        this.pauseList.container.setDepth(51);
        this.pauseList.gfx.setDepth(51);
        this.pauseList.labels.forEach(l => l.setDepth(52));
        if (this.pauseList.titleTxt) this.pauseList.titleTxt.setDepth(52);
    }

    pauseOptions() {
        if (this.pauseMode === 'editorWarn') return EDITOR_WARN;
        if (this.pauseMode === 'settings') return settingsOptions(this.audio);
        // Help and the editor now live inside Settings (see settingsOptions),
        // so they are not repeated here — one place to find them, matching how
        // Matchy Match folds everything secondary into its Settings menu.
        return [
            { label: 'Resume', value: 'resume' },
            { label: 'Help', value: 'needhelp', speakText: 'Help' },
            { label: 'Settings', value: 'settings' },
            { label: 'New Game', value: 'category', speakText: 'Choose a new game' },
            { label: 'Main Menu', value: 'title' },
            { label: 'Exit Game', value: 'exit',
              speakText: 'Exit game. Goes back to the hub.' }
        ];
    }

    /** Layout differs per page: settings needs two columns, the rest is short. */
    pauseLayout() {
        if (this.pauseMode === 'settings') {
            return Object.assign({ title: 'Settings' }, SETTINGS_LAYOUT);
        }
        if (this.pauseMode === 'editorWarn') {
            return { y:H/2+80, columns: 1, itemW: 430, itemH: 52,
                     gap: 12, fontSize: '21px' };
        }
        return { title: 'Menu', columns: 2, itemW: 320, itemH: 52,
                 gap: 14, fontSize: '21px' };
    }

    /** Rebuild in place so a toggled label updates without closing the menu. */
    refreshPause(resetIndex) {
        this.clearEditorWarning?.();
        const idx = resetIndex ? -1 : (this.pauseList ? this.pauseList.index : -1);
        if (this.pauseList) this.pauseList.destroy();
        this.pauseList = new FunScanList(this, Object.assign({
            x: W / 2, y: H / 2,
            audio: this.audio,
            fontFamily: FONT_FUN,
            options: this.pauseOptions(),
            onSelect: (opt) => this.onPauseSelect(opt)
        }, this.pauseLayout()));
        this.pauseList.index = idx;
        this.pauseList._draw();
        this.pauseList.container.setDepth(51);
        this.pauseList.gfx.setDepth(51);
        this.pauseList.labels.forEach(l => l.setDepth(52));
        if (this.pauseList.titleTxt) this.pauseList.titleTxt.setDepth(52);
        if (this.pauseMode === 'editorWarn') {
            drawWheelWarning(this, this.pauseList, () => this.onPauseSelect(EDITOR_WARN[0]));
        }
    }

    onPauseSelect(opt) {
        // Anything owned by the shared settings model is handled there, so the
        // Settings screen and this page can never drift apart.
        const handled = applySetting(opt.value, this.audio, this.pauseList);
        if (handled === 'refresh') {
            ShowStage.background(this);
            this.refreshPause();
            return;
        }
        if (handled === 'back') {
            this.pauseMode = 'menu';
            this.refreshPause(true);
            return;
        }
        if (handled === 'editor') {
            this.pauseMode = 'editorWarn';
            this.refreshPause(true);
            return;
        }

        switch (opt.value) {
            case 'resume':
                this.closePause();
                break;
            case 'needhelp':
                callForHelp(this.audio);
                break;
            case 'settings':
                this.pauseMode = 'settings';
                this.refreshPause(true);
                break;
            case 'editor-go':
                openShowNSoundEditor();
                this.pauseMode = 'settings';
                this.refreshPause(true);
                break;
            case 'editor-cancel':
                this.pauseMode = 'settings';
                this.refreshPause(true);
                break;
            case 'category':
                this.cleanup();
                this.scene.start('CategoryScene');
                break;
            case 'title':
                this.cleanup();
                this.scene.start('TitleScene');
                break;
            case 'exit':
                this.cleanup();
                exitToHub();
                break;
        }
    }

    closePause() {
        this.clearEditorWarning?.();
        this.paused = false;
        if (this.pauseList) { this.pauseList.destroy(); this.pauseList = null; }
        if (this.pauseDim) { this.pauseDim.destroy(); this.pauseDim = null; }
        // Only give the row back if it was up before — pausing mid-reveal must
        // not resurrect it over the revealed card.
        if (this._buttonsWereVisible) this.setButtonsVisible(true);
    }

    /**
     * Tear down everything this scene owns. Every field is guarded because
     * cleanup can run before create() has finished — a category can be swapped
     * from the pause menu while images are still loading.
     */
    cleanup() {
        if (this.audio) { this.audio.stopPanel(); this.audio.stopSpeech(); }
        this._buttonsWereVisible = false;
        this.closePause();
        if (this.reveal) this.reveal.hide();
        if (this.buttons) { this.buttons.destroy(); this.buttons = null; }
        if (this.wheel) { this.wheel.destroy(); this.wheel = null; }
    }
}
