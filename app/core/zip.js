// Forja Mod Maker — leer y escribir .zip / .jar (propio, sin librerías)
'use strict';

(function (root) {
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  const enc = (s) => new TextEncoder().encode(s);
  const isNode = typeof process !== 'undefined' && process.versions && process.versions.node && typeof window === 'undefined';

  async function deflateRaw(u8) {
    if (isNode) return new Uint8Array(require('zlib').deflateRawSync(u8, { level: 9 }));
    if (typeof CompressionStream === 'undefined') return null;
    const cs = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(cs).arrayBuffer());
  }
  async function inflateRaw(u8) {
    if (isNode) return new Uint8Array(require('zlib').inflateRawSync(u8));
    const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(ds).arrayBuffer());
  }

  // files: [{ name, data: Uint8Array|string }]  →  Uint8Array con el .zip
  async function writeZip(files) {
    const parts = [], central = []; let off = 0;
    const d = new Date(); const dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1); const dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const data = typeof f.data === 'string' ? enc(f.data) : f.data;
      const nameB = enc(f.name); const crc = crc32(data);
      let comp = data.length > 64 ? await deflateRaw(data) : null; let method = 8;
      if (!comp || comp.length >= data.length) { comp = data; method = 0; }
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
      h.setUint16(10, dosT, true); h.setUint16(12, dosD, true); h.setUint32(14, crc, true); h.setUint32(18, comp.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, nameB.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nameB, comp);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
      c.setUint16(12, dosT, true); c.setUint16(14, dosD, true); c.setUint32(16, crc, true); c.setUint32(20, comp.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, nameB.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nameB);
      off += 30 + nameB.length + comp.length;
    }
    const cdSize = central.reduce((s, p) => s + p.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    const all = parts.concat(central, [new Uint8Array(e.buffer)]);
    const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0)); let p = 0; for (const a of all) { out.set(a, p); p += a.length; }
    return out;
  }

  // lee el índice de un .zip/.jar; devuelve { names, read(name) → Promise<Uint8Array|null> }
  function readZip(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let eocd = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('No es un archivo .jar / .zip válido');
    const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    const entries = new Map(); const dec = new TextDecoder();
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loff = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      entries.set(name, { method, csize, loff });
      p += 46 + nlen + xlen + clen;
    }
    return {
      names: [...entries.keys()],
      has: (name) => entries.has(name),
      async read(name) {
        const e = entries.get(name); if (!e) return null;
        const start = e.loff + 30 + dv.getUint16(e.loff + 26, true) + dv.getUint16(e.loff + 28, true);
        const comp = u8.subarray(start, start + e.csize);
        return e.method === 0 ? comp.slice() : await inflateRaw(comp);
      },
      async text(name) { const b = await this.read(name); return b ? dec.decode(b) : null; }
    };
  }

  const api = { writeZip, readZip, crc32 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ForjaZip = api;
})(typeof window !== 'undefined' ? window : globalThis);
