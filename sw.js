const V = "paycalm-986c9727cc", FILES = ["./", "index.html", "en.html", "manifest.webmanifest", "manifest-en.webmanifest", "img/app-180.png", "img/app-192.png", "img/app-512.png", "img/app-mask.png", "img/bag.webp", "img/bags.webp", "img/bank.webp", "img/barber.webp", "img/basket.webp", "img/bento.webp", "img/boba.webp", "img/books.webp", "img/bulb.webp", "img/bus.webp", "img/cake.webp", "img/calendar.webp", "img/calm.webp", "img/car.webp", "img/card.webp", "img/cash.webp", "img/chain.webp", "img/chart.webp", "img/clock.webp", "img/coffee.webp", "img/dog.webp", "img/family.webp", "img/flag.webp", "img/game.webp", "img/gift.webp", "img/gone.webp", "img/grad.webp", "img/granny.webp", "img/guilty.webp", "img/hands.webp", "img/headphone.webp", "img/heart.webp", "img/house.webp", "img/island.webp", "img/jar.webp", "img/key.webp", "img/later.webp", "img/letter.webp", "img/look.webp", "img/metro.webp", "img/moon.webp", "img/noodle.webp", "img/office.webp", "img/own.webp", "img/paint.webp", "img/palms.webp", "img/parking.webp", "img/party.webp", "img/phone.webp", "img/pig.webp", "img/pill.webp", "img/plane.webp", "img/plant.webp", "img/receipt.webp", "img/redpack.webp", "img/ring.webp", "img/rocket.webp", "img/scroll.webp", "img/seed.webp", "img/selfie.webp", "img/shock.webp", "img/shrug.webp", "img/snow.webp", "img/spark.webp", "img/star.webp", "img/store.webp", "img/target.webp", "img/teddy.webp", "img/tissue.webp", "img/tree.webp", "img/trophy.webp", "img/umbrella.webp", "img/work.webp", "img/worry.webp", "img/wrench.webp", "img/yay.webp"];
addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => skipWaiting())); });
addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("paycalm-") && n !== V).map((n) => caches.delete(n)))).then(() => clients.claim())); });
addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const saved = () => caches.open(V).then((c) => c.match(r, { ignoreSearch: true }));
  // Pages: newest first, saved copy when offline or slow. Pictures: saved copy first.
  if (r.mode === "navigate") {
    const net = fetch(r.url, { cache: "no-cache" }), slow = new Promise((ok) => setTimeout(ok, 4000)).then(saved);
    e.respondWith(Promise.race([net, slow.then((x) => x || net)]).catch(() => saved().then((x) => x || Response.error())));
  }
  else e.respondWith(saved().then((x) => x || fetch(r)));
});
