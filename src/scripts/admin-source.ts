const host = document.querySelector<HTMLElement>('#admin-source');
if (host && document.documentElement.dataset.admin === 'true') {
  host.hidden = false;
  const details = document.createElement('details');
  details.className = 'admin-source-panel';
  const summary = document.createElement('summary');
  summary.textContent = '🔒 管理者ソース';
  const body = document.createElement('div');
  body.className = 'admin-source-body';
  details.append(summary, body);
  host.append(details);
  const style = document.createElement('style');
  style.textContent = `.admin-source-panel{margin:0 0 24px;padding:12px 16px;background:#f2f4f5;color:#26323a;border-radius:8px;font-size:14px}.admin-source-panel summary{cursor:pointer;font-weight:700}.admin-source-body{padding-top:12px;overflow-wrap:anywhere}.admin-source-body p{margin:8px 0}.admin-source-body button{font:inherit;padding:8px 12px;margin:4px 8px 4px 0;cursor:pointer}.admin-source-body ul{padding-left:20px}`;
  document.head.append(style);
  const text = (tag: string, value: string, parent = body) => { const el = document.createElement(tag); el.textContent = value; parent.append(el); return el; };
  const button = (label: string, handler: () => void) => { const el = document.createElement('button'); el.type = 'button'; el.textContent = label; el.addEventListener('click', handler); body.append(el); };
  let initialized = false;
  details.addEventListener('toggle', async () => {
    if (!details.open || initialized) return;
    initialized = true;
    text('p', '読み込み中…');
    try {
      const appUrl = 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
      const authUrl = 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
      const storeUrl = 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
      const [appModule, authModule, storeModule] = await Promise.all([import(/* @vite-ignore */ appUrl), import(/* @vite-ignore */ authUrl), import(/* @vite-ignore */ storeUrl)]);
      const config = { projectId: 'teluis-ops-center', appId: '1:311874080291:web:ca483a08b32423fa91eb96', apiKey: 'AIzaSyC6z48nLxSCOk5kEt7aTdNY0hfT21iG094', authDomain: 'teluis-ops-center.firebaseapp.com' };
      const app = appModule.getApps().find((entry: { name: string }) => entry.name === 'chiisoku-admin') || appModule.initializeApp(config, 'chiisoku-admin');
      const auth = authModule.getAuth(app);
      const db = storeModule.getFirestore(app);
      const allowed = ['y.fujii1715@gmail.com', 'fjiysk13.729.kr@gmail.com'];
      const showError = (error: unknown) => { body.replaceChildren(); text('p', `読み込みに失敗しました: ${error instanceof Error ? error.message : String(error)}`); button('再試行', () => { initialized = false; details.open = false; details.open = true; }); };
      authModule.onAuthStateChanged(auth, async (user: { email?: string } | null) => {
        body.replaceChildren();
        if (!user) {
          text('p', '管理者アカウントでログインすると情報源を確認できます。');
          button('Google でログイン', () => { authModule.signInWithPopup(auth, new authModule.GoogleAuthProvider()).catch(showError); });
          return;
        }
        if (!allowed.includes((user.email || '').toLowerCase())) {
          text('p', 'このアカウントは利用できません。');
          button('ログアウト', () => { authModule.signOut(auth).catch(showError); });
          return;
        }
        text('p', '情報源を読み込み中…');
        try {
          const slug = (host.dataset.slug || '').replace(/[^a-zA-Z0-9_-]+/g, '__').replace(/^_+|_+$/g, '');
          const snap = await storeModule.getDoc(storeModule.doc(db, 'article_sources', `chiisoku__${slug}`));
          body.replaceChildren();
          if (!snap.exists()) text('p', 'この記事の管理者ソースはまだ登録されていません。');
          else {
            const data = snap.data();
            if (data.evidenceLabel) text('p', `根拠区分: ${data.evidenceLabel}`);
            if (data.summary) text('p', data.summary);
            if (Array.isArray(data.sources) && data.sources.length) {
              text('p', '参照ソース');
              const list = document.createElement('ul'); body.append(list);
              for (const source of data.sources) {
                const li = document.createElement('li'); list.append(li);
                const name = String(source.name || '参照元');
                try { const url = new URL(source.url); if (!['https:', 'http:'].includes(url.protocol)) throw Error(); const a = document.createElement('a'); a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = name; li.append(a); }
                catch { li.textContent = name; }
                if (source.note) li.append(document.createTextNode(` — ${source.note}`));
              }
            }
            if (Array.isArray(data.unverifiedPoints) && data.unverifiedPoints.length) { text('p', '未確認・未確定事項'); const list = document.createElement('ul'); body.append(list); for (const point of data.unverifiedPoints) text('li', String(point), list); }
          }
          button('ログアウト', () => { authModule.signOut(auth).catch(showError); });
        } catch (error) { showError(error); }
      });
    } catch (error) { body.replaceChildren(); text('p', `初期化に失敗しました: ${error instanceof Error ? error.message : String(error)}`); }
  });
}
