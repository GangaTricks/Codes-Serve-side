javascript:(async function(){
    try {
        let DBNAME='QuizDB_1', DBKEY='quiz_dir';
        async function getDb(){return new Promise(r=>{let q=indexedDB.open(DBNAME,1);q.onupgradeneeded=e=>e.target.result.createObjectStore('h');q.onsuccess=e=>r(e.target.result)})}
        async function saveHandle(h){let d=await getDb();d.transaction('h','readwrite').objectStore('h').put(h,DBKEY)}
        async function getHandle(){let d=await getDb();return new Promise(r=>{let q=d.transaction('h').objectStore('h').get(DBKEY);q.onsuccess=e=>r(e.target.result)})}
        
        // 1. Robust Data Extraction
        let t = document.body.textContent || document.body.innerText;
        let f = [];
        try {
            let parsed = JSON.parse(t);
            // Recursively hunt for the array containing questions
            const findArr = (obj) => {
                if(Array.isArray(obj) && obj.length && obj[0].question) return obj;
                if(obj && typeof obj === 'object'){
                    for(let k of Object.values(obj)) {
                        let res = findArr(k);
                        if(res) return res;
                    }
                }
                return null;
            };
            f = findArr(parsed) || [];
        } catch(e) {
            // Fallback: extract the largest array block if pure parse fails
            let start = t.indexOf('[');
            let end = t.lastIndexOf(']');
            if(start > -1 && end > start) {
                try { f = JSON.parse(t.substring(start, end+1)); } catch(err){}
            }
        }

        // Normalize data
        let u = [...new Map(f.map(i => [i.question, {
            question: i.question||"", 
            options: i.options||[], 
            correctOption: i.correctOption||"", 
            explanation: i.explanation||""
        }])).values()];

        if(!u.length){alert("❌ No valid quiz data found. Ensure the page contains a JSON array of questions.");return;}

        // Shuffle logic (Preserved)
        let prevC=-1;
        u.forEach(q=>{
            let oIdx=q.options.indexOf(q.correctOption);
            let av=q.options.map((_,i)=>i).filter(i=>i!==oIdx&&i!==prevC);
            if(!av.length)av=q.options.map((_,i)=>i).filter(i=>i!==prevC);
            if(!av.length)av=[Math.floor(Math.random()*q.options.length)];
            let tIdx=av[Math.floor(Math.random()*av.length)];
            let oth=q.options.filter(x=>x!==q.correctOption).sort(()=>Math.random()-0.5);
            let nOpts=[];
            for(let j=0;j<q.options.length;j++){
                if(j===tIdx) nOpts.push(q.correctOption);
                else nOpts.push(oth.pop());
            }
            q.options=nOpts; prevC=tIdx;
        });

        let ex=document.getElementById('qz-root');
        if(ex) ex.remove();
        let rt=document.createElement('div');
        rt.id='qz-root';
        document.body.appendChild(rt);

        let s = { c: 0, a: new Array(u.length).fill(null), lastPal: null };

        // 2. Build Skeleton ONCE (Performance fix)
        let ph = u.map((_,i) => `<button class="qz-pal" data-i="${i}" id="pal-${i}" style="width:100%;aspect-ratio:1;border-radius:8px;background:#334155;color:#fff;border:2px solid transparent;font-weight:bold;cursor:pointer;font-size:0.95rem;transition:0.2s;">${i+1}</button>`).join('');

        rt.innerHTML = `
            <div style="position:fixed;top:0;left:0;width:100vw;height:100vh;background:#f8fafc;display:flex;z-index:9999999;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;box-sizing:border-box;">
                <div style="flex:1;display:flex;flex-direction:column;position:relative;overflow:hidden;">
                    <div style="height:60px;min-height:60px;background:#fff;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;padding:0 40px;justify-content:space-between;box-sizing:border-box;">
                        <span id="qz-hdr-txt" style="font-weight:600;color:#64748b;font-size:1.1rem;"></span>
                        <div style="width:200px;height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;">
                            <div id="qz-prog" style="height:100%;background:#3b82f6;transition:width 0.4s ease;"></div>
                        </div>
                    </div>
                    <div style="padding:25px 40px;background:#fff;border-bottom:1px solid #e2e8f0;width:100%;box-sizing:border-box;z-index:2;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);">
                        <h2 id="qz-q-title" style="margin:0;font-size:1.25rem;font-weight:normal;color:#0f172a;line-height:1.5;width:100%;"></h2>
                    </div>
                    <div id="qz-opt-area" style="flex:1;overflow-y:auto;padding:30px 40px;width:100%;box-sizing:border-box;"></div>
                    <div style="height:80px;min-height:80px;background:#fff;border-top:1px solid #e2e8f0;padding:0 40px;display:flex;justify-content:space-between;align-items:center;box-sizing:border-box;">
                        <button id="qz-prv" style="padding:12px 24px;border:none;border-radius:8px;font-size:1rem;font-weight:600;transition:0.2s;">Previous</button>
                        <button id="qz-nxt" style="padding:12px 24px;border:none;border-radius:8px;font-size:1rem;font-weight:600;transition:0.2s;">Next</button>
                    </div>
                </div>
                <div style="width:340px;background:#0f172a;color:#f8fafc;display:flex;flex-direction:column;box-shadow:-5px 0 25px rgba(0,0,0,0.1);z-index:10;box-sizing:border-box;">
                    <div style="padding:25px 30px;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;">
                        <div style="display:flex;align-items:center;gap:12px;">
                            <h3 style="margin:0;font-size:1.25rem;font-weight:600;">Dashboard</h3>
                            <button id="qz-dwn" style="background:#3b82f6;border:none;color:#fff;border-radius:6px;padding:6px 10px;font-size:0.75rem;font-weight:700;cursor:pointer;">⭳ JSON</button>
                        </div>
                        <button id="qz-cls" style="background:none;border:none;color:#64748b;font-size:2rem;cursor:pointer;line-height:1;padding:0;margin:0;">&times;</button>
                    </div>
                    <div style="padding:25px 30px;display:flex;gap:15px;border-bottom:1px solid #1e293b;">
                        <div style="flex:1;background:#1e293b;padding:15px;border-radius:12px;text-align:center;">
                            <div id="qz-stat-c" style="font-size:2rem;font-weight:700;color:#22c55e;line-height:1;">0</div>
                            <div style="font-size:0.8rem;color:#94a3b8;margin-top:6px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Correct</div>
                        </div>
                        <div style="flex:1;background:#1e293b;padding:15px;border-radius:12px;text-align:center;">
                            <div id="qz-stat-w" style="font-size:2rem;font-weight:700;color:#ef4444;line-height:1;">0</div>
                            <div style="font-size:0.8rem;color:#94a3b8;margin-top:6px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Wrong</div>
                        </div>
                    </div>
                    <div id="qz-pal-area" style="padding:25px 30px;flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;align-content:start;">
                        ${ph}
                    </div>
                </div>
            </div>
        `;

        // 3. Fast Targeted Updates (O(1) instead of O(N))
        function updateUI(){
            let q = u[s.c];
            let a = s.a[s.c];
            let cc = s.a.filter(x=>x&&x.s==='correct').length;
            let wc = s.a.filter(x=>x&&x.s==='wrong').length;
            
            document.getElementById('qz-hdr-txt').innerText = `Question ${s.c+1} of ${u.length}`;
            document.getElementById('qz-prog').style.width = `${((s.c+1)/u.length)*100}%`;
            document.getElementById('qz-stat-c').innerText = cc;
            document.getElementById('qz-stat-w').innerText = wc;
            document.getElementById('qz-q-title').innerHTML = q.question; // Allows HTML rendering natively
            
            // Render Options
            let oh = q.options.map((opt, i) => {
                let isel = a && a.v === opt;
                let iscor = opt === q.correctOption;
                let bg='#fff', bd='#e2e8f0', col='#0f172a', ic='';
                if(a){
                    if(iscor){ bg='#dcfce7'; bd='#22c55e'; col='#166534'; ic='✅ '; }
                    else if(isel){ bg='#fee2e2'; bd='#ef4444'; col='#991b1b'; ic='❌ '; }
                    else { bg='#f8fafc'; col='#94a3b8'; }
                }
                return `<button class="qz-opt" data-idx="${i}" style="display:block;width:100%;text-align:left;padding:14px 20px;margin-bottom:12px;background:${bg};border:2px solid ${bd};border-radius:10px;color:${col};font-size:1rem;font-weight:500;cursor:${a?'default':'pointer'};transition:all 0.2s;box-sizing:border-box;">${ic}${opt}</button>`;
            }).join('');
            
            let expH = a ? `<div style="background:${a.s==='correct'?'#f0fdf4':'#fef2f2'};border:1px solid ${a.s==='correct'?'#bbf7d0':'#fecaca'};padding:20px;border-radius:10px;color:#0f172a;line-height:1.6;margin-top:20px;width:100%;box-sizing:border-box;"><strong style="color:${a.s==='correct'?'#166534':'#991b1b'};display:block;margin-bottom:8px;font-size:1.1rem;font-weight:800;">${a.s==='correct'?'Excellent!':'Incorrect.'}</strong>${a.s==='wrong'?`<div style="margin-bottom:10px;font-size:1rem;">The correct answer is: <strong style="color:#166534;">${q.correctOption}</strong></div>`:''}<div style="color:#334155;font-size:1rem;">${q.explanation||'No explanation provided.'}</div></div>` : '';
            
            document.getElementById('qz-opt-area').innerHTML = oh + expH;

            // Palette Highlights
            if(s.lastPal) s.lastPal.style.border = '2px solid transparent';
            let currPal = document.getElementById(`pal-${s.c}`);
            if(currPal) { currPal.style.border = '2px solid #fff'; s.lastPal = currPal; }

            // Nav Buttons
            let prv = document.getElementById('qz-prv');
            prv.style.background = s.c>0 ? '#e2e8f0' : '#f8fafc';
            prv.style.color = s.c>0 ? '#0f172a' : '#cbd5e1';
            prv.style.cursor = s.c>0 ? 'pointer' : 'not-allowed';
            
            let nxt = document.getElementById('qz-nxt');
            nxt.style.background = s.c<u.length-1 ? '#3b82f6' : '#94a3b8';
            nxt.style.cursor = s.c<u.length-1 ? 'pointer' : 'not-allowed';
        }

        // 4. Attach Event Listeners
        updateUI();

        document.getElementById('qz-cls').onclick=()=>rt.remove();
        document.getElementById('qz-prv').onclick=()=>{ if(s.c>0){ s.c--; updateUI(); }};
        document.getElementById('qz-nxt').onclick=()=>{ if(s.c<u.length-1){ s.c++; updateUI(); }};

        // Event Delegation for Options
        document.getElementById('qz-opt-area').onclick = (e) => {
            let btn = e.target.closest('.qz-opt');
            if(btn && !s.a[s.c]) {
                let q = u[s.c];
                let v = q.options[parseInt(btn.getAttribute('data-idx'))];
                let st = v === q.correctOption ? 'correct' : 'wrong';
                s.a[s.c] = { v: v, s: st };
                let pBtn = document.getElementById(`pal-${s.c}`);
                if(pBtn) pBtn.style.background = st==='correct' ? '#22c55e' : '#ef4444';
                updateUI();
            }
        };

        // Event Delegation for Palette (Fixes the 10,000 listener lag)
        document.getElementById('qz-pal-area').onclick = (e) => {
            if(e.target.classList.contains('qz-pal')){
                s.c = parseInt(e.target.getAttribute('data-i'));
                updateUI();
            }
        };

        // JSON Download Logic (Preserved)
        document.getElementById('qz-dwn').onclick=()=>{
            let md=document.createElement('div');
            md.style.cssText='position:absolute;top:0;left:0;width:100vw;height:100vh;background:rgba(15,23,42,0.6);z-index:99999999;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(3px);';
            md.innerHTML=`<div style="background:#fff;padding:30px;border-radius:12px;width:350px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.1);"><h3 style="margin:0 0 10px 0;color:#0f172a;font-size:1.2rem;font-weight:700;">Download JSON</h3><p style="margin:0 0 20px 0;color:#64748b;font-size:0.95rem;">Enter a file name for your export:</p><input type="text" id="qz-fi" value="quiz_data_${Date.now()}" style="width:100%;padding:12px;border:2px solid #e2e8f0;border-radius:8px;font-size:1rem;margin-bottom:20px;box-sizing:border-box;outline:none;font-family:inherit;color:#0f172a;"><div style="display:flex;justify-content:flex-end;gap:10px;"><button id="qz-mc" style="padding:10px 16px;background:#f8fafc;color:#475569;border:1px solid #e2e8f0;border-radius:6px;cursor:pointer;font-weight:600;">Cancel</button><button id="qz-md" style="padding:10px 16px;background:#3b82f6;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;box-shadow:0 4px 6px -1px rgba(59,130,246,0.2);">Download</button></div></div>`;
            rt.appendChild(md);
            let ip=document.getElementById('qz-fi');ip.focus();ip.select();
            document.getElementById('qz-mc').onclick=()=>md.remove();
            document.getElementById('qz-md').onclick=async()=>{
                let fn=ip.value.trim()||'quiz_data';
                if(!fn.endsWith('.txt')&&!fn.endsWith('.json'))fn+='.txt';
                let dt=JSON.stringify(u,null,2);
                try {
                    if(!window.showDirectoryPicker) throw 0;
                    let h=await getHandle();
                    if(!h){h=await window.showDirectoryPicker({mode:'readwrite'});await saveHandle(h);}
                    if((await h.queryPermission({mode:'readwrite'}))!=='granted'){if((await h.requestPermission({mode:'readwrite'}))!=='granted')throw 0;}
                    let fh=await h.getFileHandle(fn,{create:!0}),w=await fh.createWritable();
                    await w.write(dt);await w.close();
                    let ob=document.getElementById('qz-dwn');let ot=ob.innerHTML;ob.innerHTML='✅ Saved';
                    setTimeout(()=>ob.innerHTML=ot,2000);
                } catch(er){
                    let a=document.createElement('a');a.href="data:text/plain;charset=utf-8,"+encodeURIComponent(dt);a.download=fn;a.click();
                }
                md.remove();
            };
        };
    } catch(e) {
        alert("Error: "+e.message);
    }
})();
