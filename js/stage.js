// Presentation is independent of spin targets and audio. Never put per-game display
// choices into the Hub's voice, scan, editor, pack or photo records.
const ShowStage = (() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(LS_SETTINGS)) || {}; }
    catch { /* session defaults */ }
    const view = {
        motion: ['system','full','reduced'].includes(saved.motion) ? saved.motion : 'system',
        contrast: saved.contrast === true
    };
    const reduced = () => view.motion === 'reduced' || (view.motion === 'system' && media.matches);
    function cycle(key) {
        if (key === 'contrast') view.contrast = !view.contrast;
        if (key === 'motion') view.motion = ({system:'full',full:'reduced',reduced:'system'})[view.motion];
        try { localStorage.setItem(LS_SETTINGS, JSON.stringify({...saved,...view})); }
        catch { /* play continues with session choices */ }
        document.body.style.background = view.contrast ? 'black' : '#10152e';
    }
    function options() {
        return [
            {label:'Motion: '+({system:'System',full:'Full',reduced:'Reduced'})[view.motion], value:'motion'},
            {label:'High Contrast: '+ (view.contrast?'On':'Off'), value:'contrast'}
        ];
    }
    // Static drawings are created once at the game's backing resolution.
    function texture(scene,key,draw) {
        const {width,height,left,top}=ShowView;
        const id='show-stage-'+key+'-'+height;
        if(!scene.textures.exists(id)) {
            const ss=Math.min(window.__GAME_ZOOM||1,2);
            const tex=scene.textures.createCanvas(id,width*ss,height*ss);
            const g=tex.getContext();
            g.save();g.scale(ss,ss);g.translate(-left,-top);draw(g);g.restore();
            tex.refresh();
        }
        return scene.add.image(W/2,H/2,id).setDisplaySize(width,height);
    }
    function star(g,x,y,r,color,arms=4) {
        g.beginPath();
        for(let i=0;i<arms*2;i++) {
            const a=Math.PI*i/arms-Math.PI/2;
            const k=r*(i%2===0?1:.36);
            g.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k);
        }
        g.closePath();g.fillStyle=color;g.fill();
    }
    function ellipse(g,x,y,w,h,color) {
        g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill();
    }
    function gradient(g,x,y,x2,y2,stops) {
        const grd=g.createLinearGradient(x,y,x2,y2);
        stops.forEach((color,i)=>grd.addColorStop(i/(stops.length-1),color));
        return grd;
    }
    function cabinet(g,x,y,r) {
        const gold=gradient(g,x-r,y-r,x+r,y+r,['#ffeaa6','#ed993d','#ffdf84','#c46037']);
        ellipse(g,x,y+16,r+18,r+18,'#47174c');
        ellipse(g,x,y+8,r+18,r+18,'#ae4543');
        ellipse(g,x,y,r+18,r+18,gold);
        ellipse(g,x,y,r+13,r+13,'#95354d');
        for(let i=0;i<42;i++){
            const a=Math.PI*i/21;
            ellipse(g,x+(r+7)*Math.cos(a),y+(r+7)*Math.sin(a),3.6,3.6,'#fffac0');
        }
    }
    function drawTallTheater(g,cover) {
        const {left,top,bottom,width,height}=ShowView;
        const {x,y,radius}=cover?ShowView.cover:{x:WHEEL.CX,y:WHEEL.CY,radius:WHEEL.R};
        const floor=y+radius+42;
        const sky=g.createRadialGradient(x,y,0,x,y,height*.72);
        sky.addColorStop(0,'#4a6aba');sky.addColorStop(.6,'#27215e');sky.addColorStop(1,'#111636');
        g.fillStyle=sky;g.fillRect(left,top,width,height);
        for(let i=0;i<30;i++) {
            const a=i*Math.PI/15;
            g.beginPath();g.moveTo(x,y);g.arc(x,y,height,a,a+.093);g.closePath();
            g.fillStyle='#b5d8ff12';g.fill();
        }
        for(let i=0;i<56;i++)star(g,left+((i*421)%width),top+((i*793)%(floor-top)),3+i%5,'#fff6d2ac');
        for(const side of [-1,1]){
            const edge=x+side*width/2;
            g.save();g.translate(edge,top);g.scale(-side,1);
            for(let i=3;i>=0;i--){
                g.fillStyle=gradient(g,8*i,0,8*i+34,0,['#571134','#c01850','#ff6e71','#651945']);
                g.beginPath();g.moveTo(0,0);g.lineTo(13*i+20,0);
                g.quadraticCurveTo(13*i+16,height*.17,3*i,height*.29);
                g.lineTo(0,height*.36);g.closePath();g.fill();
            }
            g.restore();
        }
        g.fillStyle=gradient(g,0,floor,0,bottom,['#8b334e','#451d45','#16123c']);
        g.fillRect(left,floor,width,bottom-floor);
        for(let i=-14;i<15;i++){
            g.beginPath();g.moveTo(x+i*25,floor);g.lineTo(x+i*82,bottom);
            g.lineWidth=2;g.strokeStyle='#1c103c55';g.stroke();
        }
        ellipse(g,x,floor,Math.min(width/2,radius+49),25,'#ffeca95b');
        cabinet(g,x,y,radius+WHEEL.RIM);
    }
    function drawTheater(g,cover) {
        if (ShowView.tall) return drawTallTheater(g,cover);
        const x=cover?718:500,y=cover?302:WHEEL.CY;
        const key=g.createRadialGradient(x,y,30,x,y,650);
        key.addColorStop(0,'#4d70bc');key.addColorStop(.62,'#26215a');key.addColorStop(1,'#111636');
        g.fillStyle=key;g.fillRect(0,0,W,H);
        for(let i=0;i<28;i++) {
            const a=i*Math.PI/14;
            g.beginPath();g.moveTo(x,y);g.arc(x,y,960,a,a+.084);g.closePath();
            g.fillStyle='#acc9ff0f';g.fill();
        }
        for(let i=0;i<49;i++)star(g,((i*4713)%937)+32,84+((i*997)%412),3+i%6,'#ffe6a5b3');
        for(let side=0;side<2;side++){
            g.save();
            if(side){g.translate(W,0);g.scale(-1,1)}
            const span=cover?80:226;
            for(let i=0;i<5;i++) {
                const offset=i*span*.17;
                g.fillStyle=gradient(g,offset,0,offset+span*.45,0,['#451139','#aa164e','#e1455e','#740e42']);
                g.beginPath();g.moveTo(offset-85,0);g.lineTo(offset+span*.62,0);
                g.bezierCurveTo(offset+span*.49,152,offset+span*.25,308,offset,358);
                g.quadraticCurveTo(offset+23,452,offset+span*.4,560);
                g.lineTo(offset-72,550);g.closePath();g.fill();
            }
            g.strokeStyle='#ffba68';g.lineWidth=13;
            g.beginPath();g.moveTo(0,375);g.quadraticCurveTo(span*.44,398,span*.78,335);g.stroke();
            g.restore();
        }
        g.fillStyle=gradient(g,0,485,0,600,['#733050','#431d44','#1e1738']);g.fillRect(0,485,W,115);
        for(let i=-20;i<=20;i++){
            g.beginPath();g.moveTo(500+i*37,485);g.lineTo(500+i*77,605);
            g.lineWidth=2;g.strokeStyle='#130e2a55';g.stroke();
        }
        for(const i of [0,1]) {
            const a=i===0?160:840;
            g.beginPath();g.moveTo(a-23,0);g.lineTo(a+23,0);g.lineTo(x+205,522);g.lineTo(x-205,522);
            g.fillStyle=gradient(g,a,0,x,522,['#fff7b200','#fffcb51b','#fff7b334']);g.fill();
        }
        ellipse(g,x,520,cover?267:308,40,'#ffeca943');
        ellipse(g,x,528,212,16,'#0e093b86');
        if(cover){
            g.fillStyle=gradient(g,0,0,480,0,['#0a1436cc','#171844f2','#18194a00']);g.fillRect(0,0,480,H);
        }
        cabinet(g,x,y,WHEEL.R+WHEEL.RIM);
    }
    function background(scene,cover=false) {
        const variant=view.contrast?'contrast':cover?'cover':scene.sys.settings.key==='WheelScene'?'theater':'flat';
        scene.stageBackdrop?.destroy();
        scene.stageBackdrop=texture(scene,variant,g=>{
            const {left,top,width,height}=ShowView;
            if(variant==='contrast'){g.fillStyle='#000';g.fillRect(left,top,width,height)}
            else if(variant==='flat'){
                g.fillStyle=gradient(g,0,top,W,top+height,['#111c45','#30235f']);g.fillRect(left,top,width,height);
                for(let i=0;i<62;i++)star(g,left+(i*271)%width,top+(i*173)%height,4,'#ffffff14');
            } else drawTheater(g,cover);
        }).setDepth(-2);
    }
    function drawCover(scene) {
        background(scene,true);
        const title = (text,x,y,size,color,stroke=0) => scene.add.text(x,y,text,{
            fontFamily:'"Baloo 2", Arial',fontSize:size+'px',fontStyle:'bold',color,
            stroke:'#281646',strokeThickness:stroke,
            shadow:{offsetY:4,color:'#451738',fill:true}
        }).setOrigin(.5);
        const {tall,top,bottom}=ShowView;
        if(tall) {
            title('Benny’s',W/2,top+40,31,'#70f1de');
            title('Show n Sound',W/2,top+95,62,'#fff0b2',6);
        } else {
            title('Benny’s',255,59,38,'#70f1de');
            title('Show n',255,117,86,'#fff5d9',5);
            title('Sound',255,189,93,'#ffd15b',5);
        }
        scene.add.text(tall?W/2:255,tall?bottom-32:548,'Space to scan   ·   Enter to select',{
            fontFamily:FONT_FUN,fontSize:'18px',color:'#fff8e2',fontStyle:'bold'
        }).setOrigin(.5);
        // Only use local bundled art for this display. Custom packs and web
        // URLs are never fetched to decorate the opening screen.
        const choices = ShownSoundPacks.getCategories().flatMap(c=>c.panels);
        const picks=['Lion','Rocket','Cow','Happy','Sunny','Train','Apple','Elephant'];
        const panels=picks.map(name=>choices.find(p=>p.title===name && p.image.startsWith('packs/demo/'))).filter(Boolean);
        if(panels.length<2) return;
        const copy=panels.map(p=>({...p}));
        const visit=scene.stageBackdrop;
        loadPanelImages(scene,copy,()=>{
            if(!scene.scene.isActive()||scene.stageBackdrop!==visit)return;
            scene.coverWheel=new Wheel(scene,{
                ...ShowView.cover,panels:copy,palette:['#fff2ce','#83e1de','#ffb5c7','#bfb5ff'],
                textureKeys:i=>copy[i]._textureKey
            });
            scene.coverWheel.container.rotation=-Math.PI/8;
        });
    }
    // Table of paired stage decorations by subject. No artwork, recordings or
    // panel definitions are changed when an animation plays.
    const motifs = {
        Cow:'daisy note', Duck:'drop wave', Pig:'heart daisy', Sheep:'cloud daisy',
        Goat:'leaf note', Turkey:'sun leaf', Rabbit:'paw daisy', Llama:'cloud heart',
        Dog:'paw heart', Cat:'paw moon', Banana:'banana glint', Strawberry:'heart leaf',
        Watermelon:'drop sun', Popcorn:'cloud star', Cookie:'heart glint', Donut:'heart star',
        Burger:'tomato leaf', Taco:'tomato sun', Carrot:'leaf daisy',
        Cloudy:'cloud glint', Snowy:'flake cloud', Windy:'leaf arrow', Thunderstorm:'bolt drop',
        Foggy:'cloud wave', Hail:'flake drop', Tornado:'cloud arrow', Hot:'sun flame', Cold:'flake glint',
        Helicopter:'cloud arrow', 'Fire Engine':'wheel drop', Motorcycle:'wheel glint', Submarine:'bubble wave',
        Horse:'leaf note', Rooster:'sun note', Lion:'paw sun', Elephant:'drop bubble',
        Monkey:'leaf banana', Giraffe:'leaf sun', Zebra:'leaf note', Tiger:'paw leaf',
        Penguin:'flake wave', Frog:'bubble leaf', Snake:'leaf diamond', Bear:'paw daisy',
        Panda:'leaf paw', Owl:'moon glint', Sunny:'sun cloud', Rainy:'drop cloud',
        Pizza:'tomato leaf', 'Ice Cream':'flake heart', Apple:'leaf heart',
        Car:'arrow wheel', Bus:'wheel arrow', Train:'cloud wheel', Boat:'wave drop',
        Aeroplane:'cloud arrow', Rocket:'glint flame', Bike:'wheel leaf', Tractor:'leaf wheel',
        Happy:'sun heart', Sad:'drop cloud', Silly:'star note', Sleepy:'moon sleep',
        Excited:'bolt star', Cross:'bolt cloud', Surprised:'wow star', Cool:'glint star',
        Love:'heart glint', Worried:'question drop', Proud:'star glint', Thinking:'question bubble',
        Yummy:'heart tomato', Yucky:'bubble bolt', Shy:'daisy heart', Brave:'star bolt',
        Calm:'wave leaf', Poorly:'plus heart', Laughing:'note heart', Quiet:'moon glint',
        Saturn:'planet glint', Star:'star glint', Moon:'moon star', Sun:'sun glint',
        'Flying Saucer':'planet beam', Earth:'leaf cloud', Alien:'planet star',
        Comet:'flame glint', Robot:'bolt wheel', Astronaut:'planet star', Satellite:'beam planet',
        Rainbow:'cloud heart', Telescope:'glint planet', Balloon:'cloud sun', Gem:'diamond glint',
        Lightning:'bolt cloud', Heart:'heart glint'
    };
    function propTexture(scene,kind) {
        const key='show-prop-'+kind;
        if(scene.textures.exists(key))return key;
        const texture=scene.textures.createCanvas(key,160,160);
        const g=texture.getContext();
        g.save();g.translate(80,80);g.scale(2,2);
        g.lineCap='round';g.lineJoin='round';
        const fill = (a,b) => gradient(g,0,-25,0,26,[a,b]);
        const gold=fill('#fff1ac','#ffac23'), ice=fill('#c2fbff','#43bde6'), pink=fill('#ffc8c6','#fd538e');
        function path(commands,color,stroke,width=4) {
            const shape=new Path2D(commands);
            if(color){ g.fillStyle=color; g.fill(shape); }
            if(stroke){ g.lineWidth=width; g.strokeStyle=stroke; g.stroke(shape); }
        }
        function line(d,c,width=5){path(d,null,c,width)}
        const shine=()=>ellipse(g,-9,-9,4,3,'#ffffffc9');
        switch(kind){
          case 'daisy':
            for(let j=0;j<6;j++)ellipse(g,17*Math.cos(j*Math.PI/3),17*Math.sin(j*Math.PI/3),11,11,'#fff1df');
            ellipse(g,0,0,11,11,gold);break;
          case 'heart':
            path('M0 25 C-52 -8 -18 -39 0 -15 C18 -39 52 -8 0 25Z',pink);shine();break;
          case 'sun':
            star(g,0,0,33,'#fff298',10);ellipse(g,0,0,18,18,gold);shine();break;
          case 'note':
            line('M-15 14V-16L18 -24V8','#6ee9d0',7);
            ellipse(g,-22,16,10,8,'#8affdc');ellipse(g,11,10,10,8,'#8affdc'); break;
          case 'cloud':
            ellipse(g,0,4,32,12,'#d5eafe');ellipse(g,-6,-7,19,16,'#fff');
            ellipse(g,13,-2,15,14,'#fff');ellipse(g,-6,1,25,11,'#fff');break;
          case 'paw':
            for(let j=0;j<4;j++)ellipse(g,(j-1.5)*14,Math.abs(j-1.5)*10-19,6,9,'#ffb39c');
            ellipse(g,0,11,20,14,pink);break;
          case 'drop':
            path('M0 -29C-15 -9 -19 -3 -19 6A19 19 0 0 0 19 6C19 -3 15 -9 0 -29Z',ice);
            line('M-10 2Q-12 9 -6 13','#fff',4);break;
          case 'wave':
            for(const y of [-6,7])line('M-29 '+y+'q7 -9 15 0t15 0 15 0 15 0','#8cf0fd',6);
            break;
          case 'leaf':
            path('M-17 18Q-39 -20 24 -26 Q34 25 -17 18Z',fill('#cdff90','#50c679'));
            line('M-24 25L13 -13M1 -1L12 0M-9 8L-10 -9','#2c8869',3);break;
          case 'tomato':
            ellipse(g,0,3,23,22,fill('#ff8984','#ff4438'));star(g,0,-16,12,'#b1ef65',5);shine();break;
          case 'banana':
            path('M-26 10Q5 17 19 -24L26 -23Q23 21 -14 22Z',gold);
            line('M-14 15Q11 13 18 -7','#fff9b4',4);break;
          case 'moon':
            path('M6 -28A29 29 0 1 0 26 15A27 27 0 0 1 6 -28Z',gold);star(g,14,-10,9,'#fff5db');break;
          case 'bubble':case 'planet':
            ellipse(g,0,0,21,21,kind==='planet'?fill('#fab2ff','#ac77fa'):'#b9efff66');
            if(kind==='planet')line('M-21 3 C-62 38 65 -5 19 -9','#fde2b4',5);
            else line('M21 0A21 21 0 1 1 20.99 -1','#bdfaff',3);
            shine();break;
          case 'bolt':path('M-1 -29H18L5 -5H21L-15 31L-7 7H-22Z',gold);break;
          case 'diamond':path('M-30 -6L-17 -22H17L30 -6L0 26Z',ice);line('M-28 -6H28M-11 -6L0 23L11 -6','#b4f4ff',3);break;
          case 'arrow':line('M-28 0H25M10 -16L28 0L10 16','#fece67',8);break;
          case 'wheel':
            ellipse(g,0,0,25,25,'#91c7ff');ellipse(g,0,0,19,19,'#213664');
            for(let j=0;j<3;j++){line('M0 -17V17','#cde7ff',3);g.rotate(Math.PI/3)}
            ellipse(g,0,0,7,7,'#fedd85');break;
          case 'flame':
            path('M0 -30C2 -12 -38 4 -8 23C20 40 32 7 0 -30Z',fill('#ffe159','#ff524a'));
            path('M0 -5Q-19 19 0 20Q19 19 0 -5Z','#fff9bc');break;
          case 'beam':
            for(let j=0;j<3;j++)line('M-25 '+(j*14-14)+'h'+(j===1?54:39),'#83f5f1',6);break;
          case 'flake':
            for(let j=0;j<6;j++){line('M0 0V-28M-8 -21L0 -13L8 -21','#d4fffc',4);g.rotate(Math.PI/3)}
            break;
          case 'plus':line('M0 -23V23M-23 0H23','#ff829f',14);break;
          case 'wow':case 'sleep':case 'question':
            g.textAlign='center';g.font='bold 61px '+FONT_FUN;g.fillStyle='#ffe485';
            g.fillText(({wow:'!',sleep:'Z',question:'?'})[kind],0,22);break;
          case 'glint':star(g,0,0,26,'#a2fff1');star(g,0,0,17,'#edfffe');break;
          default:star(g,0,0,31,gold,5);shine();
        }
        g.restore();texture.refresh();
        return key;
    }
    function revealProps(scene,panel) {
        if(view.contrast || !['packs/demo/demo.json','packs/night_sky/night_sky.json'].includes(scene.category.packFile))return;
        const pair=(motifs[panel.title]||'star glint').split(' ');
        const stage=scene.add.container(W/2,H/2).setDepth(20.5);
        const props=[];
        for(const side of [-1,1]){
            for(let i=0;i<5;i++){
                const kind=pair[i%2];
                const badge=scene.add.image(0,0,propTexture(scene,kind));
                stage.add(badge);
                props.push({badge,kind,side,i});
            }
        }
        // Perspective flight. Props rise from behind the card, swing forward
        // and settle by the curtains. A shower goes down, a bubble floats up.
        const fly=t=>{
            for(const {badge,kind,side,i} of props) {
                const local=Math.min(1,Math.max(0,(t-.042*i)/.83));
                const u=1-Math.pow(1-local,3);
                const spin=local*Math.PI;
                const z=110*Math.sin(spin)-420*(1-u);
                const lens=900/(900-z);
                const fall=kind==='drop'||kind==='flake';
                const roll=kind==='wheel'||kind==='star'||kind==='daisy';
                const x=(130+u*(225-35*(i%2)))*side;
                const y=(i-2)*78+(fall?-1:1)*(1-u)*118-(fall?-1:1)*36*Math.sin(spin);
                if (ShowView.tall) badge.setPosition(lens*y,lens*x*.8);
                else badge.setPosition(lens*x,lens*y);
                badge.setScale(lens*(i%2 ? .41 : .51));
                badge.setRotation(side*((i%2 ? .12 : -.1)+(1-u)*(roll?2.8:.31)));
                if(kind==='arrow'||kind==='beam')badge.setFlipX(side<0);
                badge.setAlpha(Math.min(1,4*local));
            }
        };
        if(reduced())fly(1);
        else{
            fly(0);
            stage.stageProgress=0;
            scene.tweens.add({
                targets:stage,stageProgress:1,duration:1080,
                onUpdate:()=>fly(stage.stageProgress)
            });
        }
        return stage;
    }
    return {view,reduced,options,cycle,background,drawCover,revealProps};
})();
