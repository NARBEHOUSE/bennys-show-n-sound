// ═══════════════════════════════════════════════════════════════════════════════
// BENNY'S SHOW N SOUND - UI
//
// ScanList below is ported VERBATIM from BENNYSFOOTBALL/js/ui.js — do not
// modify it here. This is the hub's convention: the class is duplicated per
// game rather than imported from shared/. Any ShownSound-specific menu
// behaviour belongs in a sibling class, never inside ScanList, or the next
// person to port it upstream silently breaks this game.
// ═══════════════════════════════════════════════════════════════════════════════

class ScanList {
    /**
     * @param {Phaser.Scene} scene
     * @param {object} cfg  { x, y, options:[{label,value,hint}], onSelect, audio,
     *                        title, autoScan, columns, itemW, itemH, gap }
     */
    constructor(scene, cfg) {
        this.scene = scene;
        this.audio = cfg.audio;
        this.options = cfg.options;
        this.onSelect = cfg.onSelect;
        this.index = -1;   // nothing highlighted until first manual advance or delay
        this.active = true;
        // Respect the shared scan manager: auto-scan only when the user has
        // turned it on (it defaults to OFF for Ben's games). An explicit
        // cfg.autoScan still wins if provided.
        this.autoScan = (cfg.autoScan != null)
            ? cfg.autoScan
            : (window.NarbeScanManager && window.NarbeScanManager.getSettings
                ? !!window.NarbeScanManager.getSettings().autoScan
                : false);
        this.x = cfg.x != null ? cfg.x : W / 2;
        this.y = cfg.y != null ? cfg.y : H / 2;
        this.itemW = cfg.itemW || 300;
        this.itemH = cfg.itemH || 44;
        this.gap = cfg.gap || 10;
        this.columns = cfg.columns || 1;
        this.title = cfg.title || null;
        this.transparent = !!cfg.transparent;
        this.fontSize = cfg.fontSize || '20px';
        this.bestPlayValues = null;   // Set of option values to highlight green

        this.container = scene.add.container(0, 0).setDepth(40);
        this.gfx = scene.add.graphics().setDepth(40);
        this.container.add(this.gfx);
        this.labels = [];

        this._build();
        this._draw();
        // Start at index -1: nothing is highlighted or announced until the user
        // presses Space (or taps) to make their first selection advance.
        // If auto-scan is already enabled, start the timer immediately so the
        // menu advances on its own without requiring an initial manual press.
        this._startTimer();
    }

    getScanInterval() {
        if (window.NarbeScanManager && typeof window.NarbeScanManager.getScanInterval === 'function') {
            return window.NarbeScanManager.getScanInterval();
        }
        return 2200;
    }

    _build() {
        const rows = Math.ceil(this.options.length / this.columns);
        const totalH = rows * this.itemH + (rows - 1) * this.gap;
        this.startY = this.y - totalH / 2;
        const totalW = this.columns * this.itemW + (this.columns - 1) * this.gap;
        this.startX = this.x - totalW / 2;

        if (this.title) {
            this.titleTxt = this.scene.add.text(this.x, this.startY - 40, this.title, {
                fontSize: '26px', fontFamily: 'Arial Black', color: '#FFD700',
                stroke: '#000', strokeThickness: 4
            }).setOrigin(0.5).setDepth(41);
            this.container.add(this.titleTxt);
        }

        this.zones = [];
        this.options.forEach((opt, i) => {
            const col = i % this.columns;
            const row = Math.floor(i / this.columns);
            const cx = this.startX + col * (this.itemW + this.gap) + this.itemW / 2;
            const cy = this.startY + row * (this.itemH + this.gap) + this.itemH / 2;
            const t = this.scene.add.text(cx, cy, opt.label, {
                fontSize: this.fontSize, fontFamily: 'Arial', fontStyle: 'bold', color: '#ffffff',
                wordWrap: { width: this.itemW - 16 }, align: 'center'
            }).setOrigin(0.5).setDepth(41);
            t._cx = cx; t._cy = cy;
            this.labels.push(t);
            this.container.add(t);

            // Invisible click/hover target so the menu works with a mouse too.
            const z = this.scene.add.zone(cx, cy, this.itemW, this.itemH)
                .setOrigin(0.5).setDepth(42).setInteractive({ useHandCursor: true });
            z.on('pointerover', () => {
                if (!this.active || this.index === i) return;
                this.index = i; this._draw();
                if (this.audio) this.audio.play('scan');
                this._announceCurrent(false);
            });
            z.on('pointerdown', () => {
                if (!this.active) return;
                this.index = i; this._draw(); this.select();
            });
            this.zones.push(z);
        });
    }

    _draw() {
        const g = this.gfx;
        g.clear();
        this.labels.forEach((t, i) => {
            const sel  = this.index >= 0 && i === this.index;
            const opt  = this.options[i];
            const isRec = !!(this.bestPlayValues && opt && this.bestPlayValues.has(opt.value));
            const x = t._cx - this.itemW / 2;
            const y = t._cy - this.itemH / 2;
            const r = Math.min(14, this.itemH / 2);
            if (this.transparent) {
                // Only outline the selected item; let whatever is behind show through.
                if (sel) {
                    g.lineStyle(4, 0xFFD54A, 1);
                    g.strokeRoundedRect(x - 3, y - 3, this.itemW + 6, this.itemH + 6, r + 2);
                }
                t.setColor('#ffffff');
                t.setScale(sel ? 1.04 : 1);
                return;
            }
            if (sel) {
                // Gold pill — add a green glow ring when it's also a recommended play.
                g.fillStyle(0xFFD54A, 1);
                g.fillRoundedRect(x, y, this.itemW, this.itemH, r);
                g.lineStyle(isRec ? 3 : 2, isRec ? 0x33ff88 : 0xffffff, 0.95);
                g.strokeRoundedRect(x, y, this.itemW, this.itemH, r);
                if (isRec) {
                    // Outer soft glow ring
                    g.lineStyle(4, 0x33ff88, 0.35);
                    g.strokeRoundedRect(x - 4, y - 4, this.itemW + 8, this.itemH + 8, r + 3);
                }
                t.setColor('#10240f');
                t.setScale(1.05);
            } else if (isRec) {
                // Unselected recommended play: green-tinted pill to draw attention.
                g.fillStyle(0x0d2a0d, 0.95);
                g.fillRoundedRect(x, y, this.itemW, this.itemH, r);
                g.lineStyle(2, 0x33ff88, 0.9);
                g.strokeRoundedRect(x, y, this.itemW, this.itemH, r);
                t.setColor('#a8ffcc');
                t.setScale(1);
            } else {
                // Calm translucent slate pill with a subtle border.
                g.fillStyle(0x12241a, 0.92);
                g.fillRoundedRect(x, y, this.itemW, this.itemH, r);
                g.lineStyle(1.5, 0x57a86a, 0.45);
                g.strokeRoundedRect(x, y, this.itemW, this.itemH, r);
                t.setColor('#dff3e4');
                t.setScale(1);
            }
        });
    }

    _announceCurrent(initial) {
        if (this.index < 0) return;
        const opt = this.options[this.index];
        if (!opt) return;
        const text = opt.speakText != null ? opt.speakText
                   : opt.hint ? opt.label + '. ' + opt.hint
                   : opt.label;
        if (this.audio) this.audio.speak(text, true);
    }

    _startTimer() {
        this._stopTimer();
        // Re-read from the manager live so a settings change is respected
        // whenever this is called (e.g. after resuming from the pause menu).
        if (window.NarbeScanManager && window.NarbeScanManager.getSettings) {
            this.autoScan = !!window.NarbeScanManager.getSettings().autoScan;
        }
        if (!this.autoScan) return;
        this.timer = this.scene.time.addEvent({
            delay: this.getScanInterval(),
            loop: true,
            callback: () => {
                // Live-check on every tick so toggling in the pause settings
                // stops (or starts) scanning without needing to recreate the menu.
                if (window.NarbeScanManager && window.NarbeScanManager.getSettings) {
                    const live = !!window.NarbeScanManager.getSettings().autoScan;
                    if (live !== this.autoScan) {
                        this.autoScan = live;
                        if (!live) { this._stopTimer(); return; }
                    }
                }
                this.next(true);
            }
        });
    }

    _stopTimer() {
        if (this.timer) { this.timer.remove(); this.timer = null; }
    }

    next(fromTimer) {
        if (!this.active) return;
        this.index = this.index < 0 ? 0 : (this.index + 1) % this.options.length;
        this._draw();
        if (this.audio) this.audio.play('scan');
        this._announceCurrent(false);
        if (!fromTimer) this._startTimer(); // reset timer on manual advance
    }

    prev(fromTimer) {
        if (!this.active) return;
        this.index = this.index < 0 ? this.options.length - 1 : (this.index - 1 + this.options.length) % this.options.length;
        this._draw();
        if (this.audio) this.audio.play('scan');
        this._announceCurrent(false);
        if (!fromTimer) this._startTimer();
    }

    select() {
        if (!this.active) return;
        if (this.index < 0) return; // nothing highlighted yet — Enter does nothing
        const opt = this.options[this.index];
        if (this.audio) this.audio.play('select');
        if (this.onSelect) this.onSelect(opt, this.index);
    }

    // Pin all elements to the camera so they stay put during zoom/pan.
    setScrollFactor(f) {
        this.gfx.setScrollFactor(f);
        this.labels.forEach(t => t.setScrollFactor(f));
        if (this.titleTxt) this.titleTxt.setScrollFactor(f);
        if (this.zones) this.zones.forEach(z => z.setScrollFactor(f));
        return this;
    }

    destroy() {
        this.active = false;
        this._stopTimer();
        if (this.zones) this.zones.forEach(z => z.destroy());
        this.gfx.destroy();
        this.labels.forEach(t => t.destroy());
        if (this.titleTxt) this.titleTxt.destroy();
        this.container.destroy();
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// Reveal — the centre-pop.
//
// When the wheel stops, the winning artwork flies out of its sector to the
// middle of the screen at REVEAL.SIZE * R with its title underneath, and the
// wheel dims behind it. Reading a 46px image inside a thin sector is hard; a
// large centred one is not. This is the highest-value accessibility behaviour
// in the game, and it is on by default.
// ═══════════════════════════════════════════════════════════════════════════════

class Reveal {
    constructor(scene) {
        this.scene = scene;
        this.showing = false;
        this.obj = null;
        this.label = null;
        this.card = null;
        this.dim = null;
        // Screen rect of the card, so touch users can be given the same two
        // choices the keyboard has: tap the card to replay, tap off it to go back.
        this.bounds = null;
    }

    /** Is this screen point inside the revealed card? */
    hitTest(x, y) {
        const b = this.bounds;
        if (!this.showing || !b) return false;
        return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }

    /**
     * @param {Wheel} wheel
     * @param {number} index    winning sector
     * @param {object} panel    normalised panel
     * @param {Function} [onShown]
     */
    show(wheel, index, panel, onShown) {
        this.hide();
        this.showing = true;
        const start = wheel.panelWorldPoint(index);
        const still = ShowStage.reduced();
        const high = ShowStage.view.contrast;
        const immersive = !high;
        const cx = W/2, cy = REVEAL.CARD_Y-5;
        const cardW=460, cardH=426;
        this.bounds = { x:cx-cardW/2,y:cy-cardH/2,w:cardW,h:cardH };
        this.dim = this.scene.add.graphics().setDepth(20);
        this.dim.fillStyle(high ? 0 : 0x0b1028,high?1:immersive ? .53 : .83);
        this.dim.fillRect(0,-300,W,H+600);
        this.effects = ShowStage.revealProps(this.scene,panel);
        this.card = this.scene.add.graphics().setDepth(21);
        const card = this.card;
        const {x,y}=this.bounds;
        if(immersive){
            for(let i=16;i>0;i-=4){
                card.fillStyle(i>8?0x592248:0xb24b50);
                card.fillRoundedRect(x,y+i,cardW,cardH,36);
            }
        }
        card.fillStyle(high?0:0x20204d,1);
        card.fillRoundedRect(x,y,cardW,cardH,36);
        card.lineStyle(high?5:7,high?0xffffff:0xffd560);
        card.strokeRoundedRect(x,y,cardW,cardH,36);
        if(immersive) {
            card.lineStyle(3,0xf798b7);
            card.strokeRoundedRect(x+10,y+10,cardW-20,cardH-20,25);
            for(let i=0;i<11;i++) for (const sign of [-1,1]){
                card.fillStyle(i%2?0xffebbc:0xffc9db,1);
                card.fillCircle(cx+sign*199,y+47+i*33,4);
            }
        }
        const key=panel._textureKey;
        const hasTexture=key&&this.scene.textures.exists(key);
        const hasArt=hasTexture||panel.emoji;
        const title=panel.title||panel.altTitle||'';
        if(hasArt && title) {
            this.label=this.scene.add.text(cx,y+cardH-55,title,{
                fontFamily:FONT_FUN,fontSize:'45px',fontStyle:'bold',
                color:high?'#fff':'#ffe796',align:'center',
                wordWrap:{width:374,useAdvancedWrap:true}
            }).setOrigin(.5).setDepth(23);
            this.label.setScale(Math.min(1,87/this.label.height,370/this.label.width));
        }
        const artY=this.label ? cy-38 : cy;
        const size=this.label ? 278 : 330;
        let targetScale=1;
        if(hasTexture && !panel.emoji) {
            this.obj=this.scene.add.image(cx,artY,key);
            targetScale=size/Math.max(this.obj.width,this.obj.height);
        } else if(panel.emoji) {
            this.obj=makeEmoji(this.scene,cx,artY,panel.emoji,size);
            targetScale=this.obj._baseScale;
        } else {
            this.obj=this.scene.add.text(cx,artY,title||'?',{
                fontFamily:FONT_FUN,fontSize:'60px',fontStyle:'bold',color:'#fff',
                wordWrap:{width:350,useAdvancedWrap:true},align:'center'
            }).setOrigin(.5);
            targetScale=Math.min(1,340/this.obj.width,330/this.obj.height);
        }
        this.obj.setDepth(22).setScale(targetScale);
        if(still) {
            onShown?.();
            return;
        }
        // One entrance. The card remains still and dismissible until the
        // next deliberate press. Dismissing early cancels the pending sound.
        const art=this.obj;
        art.setPosition(start.x,start.y).setRotation(Math.atan2(Math.sin(start.rot),Math.cos(start.rot)))
           .setScale(targetScale*(wheel.artSize()/size));
        this.scene.tweens.add({
            targets:art,x:cx,y:artY,rotation:0,scale:targetScale,
            duration:REVEAL.MS,ease:immersive?'Back.easeOut':'Cubic.easeOut',
            onComplete:()=>{if(this.showing&&this.obj===art)onShown?.()}
        });
    }

    hide() {
        if (!this.showing) return;
        this.showing = false;
        [this.obj, this.label, this.card, this.dim, this.effects].forEach(o => {
            if (o) { this.scene.tweens.killTweensOf(o); o.destroy(); }
        });
        this.obj = this.label = this.card = this.dim = this.effects = null;
        this.bounds = null;
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// ScanInput — the single, shared switch-input controller used by every scene.
// Implements the canonical Benny's Hub scheme so all games behave identically:
//   • SPACE tap (press + quick release)  → scan FORWARD
//   • SPACE held ≥ longPress (3s)        → scan BACKWARD, repeating every
//                                          NarbeScanManager scan interval
//   • ENTER tap                          → select / confirm
// Hold-to-charge gestures (passing / kicking) are handled through the optional
// isChargePhase / chargeStart / chargeRelease handlers and use ENTER so that
// SPACE always stays a pure navigation key. All commits happen on key UP and
// OS key-repeat is ignored, so holding a key never machine-guns the menu.
// ═══════════════════════════════════════════════════════════════════════════════
class ScanInput {
    /**
     * @param {Phaser.Scene} scene
     * @param {object} h handlers: forward, backward, select, escape,
     *        isChargePhase, chargeStart, chargeRelease, pause
     */
    constructor(scene, h) {
        this.scene = scene;
        this.h = h || {};
        this.longPress = 3000;   // hold SPACE this long → backward scanning
        this.s = {
            spaceDown: false, spaceTimer: null, backTimer: null, spaceLong: false,
            enterDown: false, aiming: false,
            // Set by _clearSpaceState() (play selected). Blocks any new hold-backward
            // sequence until a genuine keyup arrives, preventing the adaptive-switch
            // "re-fire" bug where the switch sends a fresh keydown (e.repeat=false)
            // while the key is still physically held, re-starting the 3-s timer.
            awaitingSpaceRelease: false
        };
        this._kd = (e) => this._down(e);
        this._ku = (e) => this._up(e);
        window.addEventListener('keydown', this._kd);
        window.addEventListener('keyup', this._ku);

        // If the window loses focus while Space is held the keyup never arrives,
        // leaving spaceDown=true and backTimer running forever. Reset everything
        // on blur or page-hide so the stuck-autoscan bug can't happen.
        this._onBlur = () => this._clearSpaceState();
        window.addEventListener('blur', this._onBlur);
        // visibilitychange covers tab-switching and OS overlays that don't
        // always fire a blur event (e.g. Surface Pro adaptive-switch software).
        this._onHidden = () => { if (document.visibilityState === 'hidden') this._clearSpaceState(); };
        document.addEventListener('visibilitychange', this._onHidden);

        // Phaser keyboard key used for physical cross-check in the backTimer.
        this._spaceKey = (scene.input && scene.input.keyboard)
            ? scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
            : null;

        // Pointer / touch only drives the hold-to-charge gestures. Menu buttons
        // handle their own clicks (see ScanList zones), so a click on empty space
        // never fires an accidental select.
        // Pointer/touch uses isPointerChargePhase (excludes receiver-select phase)
        // so a pan drag during receiver selection doesn't accidentally start a throw.
        this._isPointerCharge = () => {
            if (this.h.isPointerChargePhase) return !!this.h.isPointerChargePhase();
            return this._isCharge();
        };
        this._pd = () => { if (this._isPointerCharge()) this._chargeStart(); };
        this._pu = () => { if (this._isPointerCharge()) this._chargeRelease(); };
        scene.input.on('pointerdown', this._pd);
        scene.input.on('pointerup', this._pu);

        scene.events.once('shutdown', () => this.destroy());
        scene.events.once('destroy', () => this.destroy());
    }

    // Reset all Space-related state. Called on window blur (missed keyup guard)
    // AND after every play selection. Sets awaitingSpaceRelease so that any
    // adaptive-switch keydown still in flight is ignored until a real keyup lands.
    _clearSpaceState() {
        if (this.s.spaceTimer) { clearTimeout(this.s.spaceTimer); this.s.spaceTimer = null; }
        if (this.s.backTimer)  { clearInterval(this.s.backTimer);  this.s.backTimer  = null; }
        this.s.spaceDown = false;
        this.s.spaceLong = false;
        this.s.aiming    = false;
        this.s.awaitingSpaceRelease = true;
    }

    _interval() {
        return (window.NarbeScanManager && window.NarbeScanManager.getScanInterval)
            ? window.NarbeScanManager.getScanInterval() : 2000;
    }
    _isCharge() { return !!(this.h.isChargePhase && this.h.isChargePhase()); }
    _chargeStart() { if (this.h.chargeStart) this.h.chargeStart(); }
    _chargeRelease() { if (this.h.chargeRelease) this.h.chargeRelease(); }
    _isAim() { return !!(this.h.isAimPhase && this.h.isAimPhase()); }

    _down(e) {
        if (e.repeat) return;
        if (e.code === 'Space') {
            e.preventDefault();
            // During an aiming phase: flip direction and start sweeping on
            // each new press; stop on release. Matches P3GL aim behaviour.
            if (this._isAim()) {
                // Cancel any pending non-aim scan state that may have leaked
                // through a phase transition while Space was held (adaptive
                // switches can fire a fresh keydown without e.repeat=true).
                if (this.s.spaceTimer) { clearTimeout(this.s.spaceTimer); this.s.spaceTimer = null; }
                if (this.s.backTimer)  { clearInterval(this.s.backTimer);  this.s.backTimer  = null; }
                this.s.spaceDown = false; this.s.spaceLong = false;
                if (this.s.aiming) return; // already in aim — ignore
                this.s.aiming = true;
                if (this.h.aimStart) this.h.aimStart();
                return;
            }
            // If a play was just selected, ignore Space until the key is physically
            // released (keyup clears awaitingSpaceRelease). This prevents the adaptive-
            // switch from re-firing a non-repeat keydown with the key still held.
            if (this.s.awaitingSpaceRelease) return;
            if (this.s.spaceDown || this.s.spaceTimer || this.s.backTimer) return;
            this.s.spaceDown = true; this.s.spaceLong = false;
            this.s.spaceTimer = setTimeout(() => {
                this.s.spaceLong = true;
                if (this.h.backward) this.h.backward();
                this.s.backTimer = setInterval(() => {
                    // Cross-check Phaser's physical key state so a missed keyup
                    // (window blur, focus switch, etc.) doesn't keep this running
                    // when autoScan is off and Space isn't actually held.
                    // Default to false (stop) when _spaceKey is unavailable so
                    // a missing Phaser key reference never keeps the timer alive.
                    const physicallyDown = !!(this._spaceKey && this._spaceKey.isDown);
                    if (this.s.spaceDown && physicallyDown) { if (this.h.backward) this.h.backward(); }
                    else { this.s.spaceDown = false; clearInterval(this.s.backTimer); this.s.backTimer = null; }
                }, this._interval());
                this.s.spaceTimer = null;
            }, this.longPress);
        } else if (e.code === 'Enter') {
            e.preventDefault();
            if (this.s.enterDown) return;
            this.s.enterDown = true; this.s.enterLong = false;
            if (this._isCharge()) {
                this._chargeStart();
            }
        } else if (e.code === 'Escape') {
            if (this.h.escape) this.h.escape();
        }
    }

    _up(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            // A genuine keyup means the key was released — unblock future presses.
            this.s.awaitingSpaceRelease = false;
            // Capture state BEFORE clearing so we know what to fire.
            const wasAiming   = this.s.aiming;
            const wasShortNav = this.s.spaceDown && !this.s.spaceLong;
            // Unconditionally clear ALL space state on every keyup.
            // This is the primary defence against stuck backTimers: it works
            // regardless of how the state got into an inconsistent condition
            // (phase transitions during adaptive-switch long-holds, missed
            // keyups from focus loss, etc.).
            this.s.aiming    = false;
            this.s.spaceDown = false;
            this.s.spaceLong = false;
            if (this.s.spaceTimer) { clearTimeout(this.s.spaceTimer); this.s.spaceTimer = null; }
            if (this.s.backTimer)  { clearInterval(this.s.backTimer);  this.s.backTimer  = null; }
            // Fire the appropriate callback.
            if (wasAiming && this.h.aimStop) this.h.aimStop();
            else if (wasShortNav && this.h.forward) this.h.forward();
            return;
        }
        if (e.code === 'Enter' && this.s.enterDown) {
            e.preventDefault();
            this.s.enterDown = false;
            if (this._isCharge()) this._chargeRelease();
            else if (this.h.select) this.h.select();
        }
    }

    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;
        window.removeEventListener('keydown', this._kd);
        window.removeEventListener('keyup', this._ku);
        window.removeEventListener('blur', this._onBlur);
        document.removeEventListener('visibilitychange', this._onHidden);
        if (this.s.spaceTimer) clearTimeout(this.s.spaceTimer);
        if (this.s.backTimer) clearInterval(this.s.backTimer);
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// FunScanList — the candy-coloured button style.
//
// ScanList itself is a verbatim port and must stay byte-identical (see the
// header). Its Football palette is muted olive-green, which reads serious next
// to a fairground wheel. So the look is changed the sanctioned way: a subclass
// that overrides _draw() only. All the scanning behaviour, timers, TTS and
// mouse handling are inherited untouched.
// ═══════════════════════════════════════════════════════════════════════════════

class FunScanList extends ScanList {
    constructor(scene,cfg) {
        super(scene,{...cfg,...ShowView.list(scene,cfg)});
    }
    _draw() {
        const g=this.gfx;
        g.clear();
        const high=ShowStage.view.contrast;
        this.labels.forEach((t,i)=>{
            const active=i===this.index;
            const w=this.itemW,h=this.itemH,x=t._cx-w/2,y=t._cy-h/2;
            const radius=Math.min(17,h*.32);
            if(t.style.fontFamily!==FONT_FUN)t.setFontFamily(FONT_FUN);
            const play=this.options[i].value==='play';
            const light=active||(!high&&play);
            if(!high){
                g.fillStyle(0x050b27, .7);
                g.fillRoundedRect(x,y+6,w,h,radius);
            }
            const fill=active?0xffdb49:high?0x000000:play?0x70ecda:0x41397c;
            g.fillStyle(fill,1);
            g.fillRoundedRect(x,y,w,h,radius);
            g.lineStyle(active?5:high?3:2,active||high?0xffffff:play?0xbcfff1:0x8c82cf);
            g.strokeRoundedRect(x,y,w,h,radius);
            if(active){
                g.fillStyle(0x17112b);
                g.fillTriangle(x+9,y+h/2-7,x+18,y+h/2,x+9,y+h/2+7);
            }
            t.setColor(light?'#17112b':'#ffffff');
            t.setScale(Math.min(1,(w-40)/Math.max(1,t.width),(h-8)/Math.max(1,t.height)));
        });
    }
}


// ═══════════════════════════════════════════════════════════════════════════════
// Party — confetti and sparkles for the landing celebration.
//
// One shared 1x1 white texture, tinted per particle, so the whole effect costs
// a single texture and one emitter rather than dozens of game objects.
// ═══════════════════════════════════════════════════════════════════════════════

class Party {
    constructor(scene) {
        this.scene = scene;
        this.key = 'ss_party_dot';
        if (!scene.textures.exists(this.key)) {
            const tex = scene.textures.createCanvas(this.key, 12, 12);
            const ctx = tex.getContext();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 12, 12);
            tex.refresh();
        }
    }

    /** Confetti burst centred on (x, y). */
    burst(x, y, count) {
        try {
            const em = this.scene.add.particles(0, 0, this.key, {
                lifespan: { min: 900, max: 1700 },
                speed: { min: 180, max: 520 },
                angle: { min: 190, max: 350 },      // upward fan
                gravityY: 700,
                scale: { min: 0.35, max: 1.0 },
                rotate: { min: -220, max: 220 },
                alpha: { start: 1, end: 0.25 },
                tint: PARTY,
                emitting: false
            }).setDepth(20.1);
            em.explode(count || 55, x, y);
            // Emitters are one-shot here; clean up once the longest life ends.
            this.scene.time.delayedCall(2200, () => em.destroy());
        } catch (e) {
            // Particles are pure decoration — never let them break a spin.
            console.warn('[ShowNSound] confetti unavailable', e);
        }
    }
}
