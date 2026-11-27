import fs from "node:fs";
import path from "node:path";
import https from "node:https";

const images = {
  "shoe-kids-sneaker.jpg": "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&auto=format&fit=crop&q=80",
  "shoe-kids-boots.jpg": "https://images.unsplash.com/photo-1579338559194-a162d19bf842?w=800&auto=format&fit=crop&q=80",
  "shoe-kids-sandals.jpg": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
  "shoe-men-derby.jpg": "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=800&auto=format&fit=crop&q=80",
  "shoe-men-loafer.jpg": "https://images.unsplash.com/photo-1582845512747-e42001c95638?w=800&auto=format&fit=crop&q=80",
  "shoe-men-sneaker.jpg": "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&auto=format&fit=crop&q=80",
  "shoe-women-heel.jpg": "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&auto=format&fit=crop&q=80",
  "shoe-women-boot.jpg": "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80",
  "shoe-women-sandals.jpg": "https://images.unsplash.com/photo-1562273138-f46be4ebdf33?w=800&auto=format&fit=crop&q=80",
  "shoe-women-sneaker.jpg": "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&auto=format&fit=crop&q=80",
  "cat-kids.jpg": "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=800&auto=format&fit=crop&q=80",
  "cat-promo.jpg": "https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&auto=format&fit=crop&q=80",
};

const dir = path.resolve("src/assets");
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

function download(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return download(res.headers.location, dest).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Status ${res.statusCode} for ${url}`));
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on("finish", () => {
        file.close(() => resolve());
      });
      file.on("error", (err) => {
        fs.unlink(dest, () => reject(err));
      });
    }).on("error", reject);
  });
}

async function run() {
  for (const [name, url] of Object.entries(images)) {
    const dest = path.join(dir, name);
    try {
      await download(url, dest);
      console.log(`OK: ${name} (${fs.statSync(dest).size} bytes)`);
    } catch (e) {
      console.error(`FAILED: ${name}`, e.message);
    }
  }
}

run();
