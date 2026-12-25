// Forja Mod Maker — leer el .jar de Forge para saber la versión de Minecraft y de Forge
'use strict';

(function (root) {
  const Zip = typeof module !== 'undefined' && module.exports ? require('./zip.js') : root.ForjaZip;

  function fromName(name) {
    const m = /(\d+\.\d+(?:\.\d+)?)-(?:forge-)?(\d+\.\d+\.\d+)/i.exec(name || '');
    return m ? { mc: m[1], forge: m[2] } : null;
  }
  function manifestSections(txt) {
    const secs = {}; let cur = '_main'; secs[cur] = {};
    txt.replace(/\r/g, '').replace(/\n /g, '').split('\n').forEach(l => {
      if (!l.trim()) return; const i = l.indexOf(':'); if (i < 0) return;
      const k = l.slice(0, i).trim(), v = l.slice(i + 1).trim();
      if (k === 'Name') { cur = v; secs[cur] = secs[cur] || {}; } else secs[cur][k] = v;
    });
    return secs;
  }

  // u8: bytes del jar, fileName: nombre del archivo (ayuda si el jar no dice nada)
  async function inspectForgeJar(u8, fileName) {
    const z = Zip.readZip(u8);
    const info = { kind: 'desconocido', mc: null, forge: null, file: fileName || '' };
    const prof = await z.text('install_profile.json');
    if (prof) {
      try { const j = JSON.parse(prof); info.kind = 'instalador'; info.mc = j.minecraft || null; const v = String(j.version || ''); const m = /forge-(\d+\.\d+\.\d+)/.exec(v); if (m) info.forge = m[1]; } catch (e) {}
    }
    if (!info.forge) {
      const vj = await z.text('version.json');
      if (vj) { try { const j = JSON.parse(vj); const f = fromName(j.id); if (f) Object.assign(info, f); if (j.inheritsFrom) info.mc = j.inheritsFrom; info.kind = info.kind === 'desconocido' ? 'versión' : info.kind; } catch (e) {} }
    }
    const man = await z.text('META-INF/MANIFEST.MF');
    if (man) {
      const s = manifestSections(man);
      const f = s['net/minecraftforge/versions/forge/'], mc = s['net/minecraftforge/versions/mcp/'];
      if (f && f['Implementation-Version']) { info.forge = info.forge || f['Implementation-Version']; info.kind = info.kind === 'desconocido' ? 'forge universal' : info.kind; }
      if (mc && mc['Implementation-Version']) info.mc = info.mc || mc['Implementation-Version'];
    }
    if (z.has('net/minecraftforge/registries/DeferredRegister.class')) info.hasForgeClasses = true;
    if (!info.mc || !info.forge) { const f = fromName(fileName); if (f) { info.mc = info.mc || f.mc; info.forge = info.forge || f.forge; } }
    if (info.kind === 'desconocido' && info.forge) info.kind = 'forge';
    info.ok = !!(info.mc && info.forge);
    return info;
  }

  const api = { inspectForgeJar, fromName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ForjaForgeJar = api;
})(typeof window !== 'undefined' ? window : globalThis);
