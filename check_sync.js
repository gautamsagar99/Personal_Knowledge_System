

async function test() {
  try {
    const res = await fetch('https://sagarserver.duckdns.org/api/sync');
    const data = await res.json();
    console.log("Server items count:", data.items ? data.items.length : data);
    if (data.items) {
      data.items.forEach(i => console.log(`${i.id} | ${i.title} | del:${i.deleted} | v:${i.version}`));
    }
  } catch (e) {
    console.error("Fetch failed:", e.message);
  }
}

test();
