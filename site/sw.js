const cache='tonepath-v1',files=['./','index.html','app.css','app.js','pitch.js','app.webmanifest','192.png','512.png'].map(s=>new URL(s,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(e.request.method==='GET'&&files.includes(e.request.url))e.respondWith(caches.open(cache).then(async c=>await c.match(e.request)||fetch(e.request)))
}