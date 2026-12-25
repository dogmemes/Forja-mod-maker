// Forja Mod Maker — escritor de archivos .class (bytecode de Java) hecho a mano.
// Así no hace falta tener el JDK ni compilar Java: Forja escribe el bytecode directo.
// Solo genera código "en línea recta" (sin saltos), por eso no necesita StackMapTable.
'use strict';

(function (root) {
  class Bytes {
    constructor() { this.a = []; }
    u1(v) { this.a.push(v & 255); return this; }
    u2(v) { this.a.push((v >> 8) & 255, v & 255); return this; }
    u4(v) { this.a.push((v >>> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, v & 255); return this; }
    raw(arr) { for (const b of arr) this.a.push(b); return this; }
    get length() { return this.a.length; }
    bytes() { return Uint8Array.from(this.a); }
  }
  // UTF-8 "modificado" de Java (sin caracteres nulos; los de 4 bytes van como pares)
  function mutf8(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c !== 0 && c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  class ConstPool {
    constructor() { this.items = [null]; this.map = new Map(); }
    add(key, write, wide) { if (this.map.has(key)) return this.map.get(key); const i = this.items.length; this.items.push(write); if (wide) this.items.push(null); this.map.set(key, i); return i; }
    utf8(s) { return this.add('U' + s, (b) => { const m = mutf8(s); b.u1(1).u2(m.length).raw(m); }); }
    cls(name) { const u = this.utf8(name); return this.add('C' + name, (b) => b.u1(7).u2(u)); }
    str(s) { const u = this.utf8(s); return this.add('S' + s, (b) => b.u1(8).u2(u)); }
    int(v) { return this.add('I' + v, (b) => b.u1(3).u4(v | 0)); }
    float(v) { const f = new DataView(new ArrayBuffer(4)); f.setFloat32(0, v); const bits = f.getUint32(0); return this.add('F' + bits, (b) => b.u1(4).u4(bits)); }
    nat(n, d) { const a = this.utf8(n), c = this.utf8(d); return this.add('N' + n + ' ' + d, (b) => b.u1(12).u2(a).u2(c)); }
    field(o, n, d) { const c = this.cls(o), t = this.nat(n, d); return this.add('f' + o + '.' + n + d, (b) => b.u1(9).u2(c).u2(t)); }
    method(o, n, d) { const c = this.cls(o), t = this.nat(n, d); return this.add('m' + o + '.' + n + d, (b) => b.u1(10).u2(c).u2(t)); }
    imethod(o, n, d) { const c = this.cls(o), t = this.nat(n, d); return this.add('i' + o + '.' + n + d, (b) => b.u1(11).u2(c).u2(t)); }
    write(b) { b.u2(this.items.length); for (const w of this.items) if (w) w(b); }
  }

  // cuántos "espacios" de pila usa un descriptor: J y D ocupan 2
  function argSlots(desc) {
    let n = 0, i = 1;
    while (desc[i] !== ')') {
      const c = desc[i];
      if (c === 'J' || c === 'D') { n += 2; i++; }
      else if (c === 'L') { n++; i = desc.indexOf(';', i) + 1; }
      else if (c === '[') { while (desc[i] === '[') i++; if (desc[i] === 'L') i = desc.indexOf(';', i) + 1; else i++; n++; }
      else { n++; i++; }
    }
    return n;
  }
  function retSlots(desc) { const r = desc.slice(desc.indexOf(')') + 1); return r === 'V' ? 0 : (r === 'J' || r === 'D' ? 2 : 1); }

  // código de un método, con cálculo automático de la pila máxima (no hay saltos)
  class Code {
    constructor(cp, maxLocals) { this.cp = cp; this.b = new Bytes(); this.sp = 0; this.max = 0; this.maxLocals = maxLocals; }
    push(n) { this.sp += n; if (this.sp > this.max) this.max = this.sp; }
    pop(n) { this.sp -= n; if (this.sp < 0) throw new Error('pila negativa en el bytecode'); }
    op(o) { this.b.u1(o); return this; }
    aload(i) { if (i <= 3) this.op(0x2a + i); else this.op(0x19).b.u1(i); this.push(1); return this; }
    astore(i) { if (i <= 3) this.op(0x4b + i); else this.op(0x3a).b.u1(i); this.pop(1); return this; }
    iconst(v) {
      v |= 0;
      if (v >= -1 && v <= 5) this.op(0x03 + v);
      else if (v >= -128 && v <= 127) this.op(0x10).b.u1(v);
      else if (v >= -32768 && v <= 32767) this.op(0x11).b.u2(v);
      else this.ldcIdx(this.cp.int(v));
      if (v >= -32768 && v <= 32767) this.push(1);
      return this;
    }
    fconst(v) { if (v === 0 && 1 / v > 0) { this.op(0x0b); this.push(1); } else if (v === 1) { this.op(0x0c); this.push(1); } else if (v === 2) { this.op(0x0d); this.push(1); } else this.ldcIdx(this.cp.float(v)); return this; }
    ldcIdx(i) { if (i < 256) this.op(0x12).b.u1(i); else this.op(0x13).b.u2(i); this.push(1); return this; }
    ldc(s) { return this.ldcIdx(this.cp.str(s)); }
    aconstNull() { this.op(0x01); this.push(1); return this; }
    dup() { this.op(0x59); this.push(1); return this; }
    popv() { this.op(0x57); this.pop(1); return this; }
    anew(c) { this.op(0xbb).b.u2(this.cp.cls(c)); this.push(1); return this; }
    checkcast(c) { this.op(0xc0).b.u2(this.cp.cls(c)); return this; }
    getstatic(o, n, d) { this.op(0xb2).b.u2(this.cp.field(o, n, d)); this.push(d === 'J' || d === 'D' ? 2 : 1); return this; }
    putstatic(o, n, d) { this.op(0xb3).b.u2(this.cp.field(o, n, d)); this.pop(d === 'J' || d === 'D' ? 2 : 1); return this; }
    getfield(o, n, d) { this.op(0xb4).b.u2(this.cp.field(o, n, d)); this.pop(1); this.push(d === 'J' || d === 'D' ? 2 : 1); return this; }
    putfield(o, n, d) { this.op(0xb5).b.u2(this.cp.field(o, n, d)); this.pop(1 + (d === 'J' || d === 'D' ? 2 : 1)); return this; }
    invokestatic(o, n, d, itf) { this.op(0xb8).b.u2(itf ? this.cp.imethod(o, n, d) : this.cp.method(o, n, d)); this.pop(argSlots(d)); this.push(retSlots(d)); return this; }
    invokevirtual(o, n, d) { this.op(0xb6).b.u2(this.cp.method(o, n, d)); this.pop(argSlots(d) + 1); this.push(retSlots(d)); return this; }
    invokespecial(o, n, d) { this.op(0xb7).b.u2(this.cp.method(o, n, d)); this.pop(argSlots(d) + 1); this.push(retSlots(d)); return this; }
    invokeinterface(o, n, d) { const a = argSlots(d); this.op(0xb9).b.u2(this.cp.imethod(o, n, d)); this.b.u1(a + 1).u1(0); this.pop(a + 1); this.push(retSlots(d)); return this; }
    ret() { this.op(0xb1); return this; }
    areturn() { this.op(0xb0); this.pop(1); return this; }
    ireturn() { this.op(0xac); this.pop(1); return this; }
  }

  const ACC = { PUBLIC: 0x0001, PRIVATE: 0x0002, STATIC: 0x0008, FINAL: 0x0010, SUPER: 0x0020, SYNTHETIC: 0x1000, INTERFACE: 0x0200, ABSTRACT: 0x0400 };

  class ClassFile {
    constructor(name, superName, interfaces, access) {
      this.cp = new ConstPool(); this.name = name; this.superName = superName || 'java/lang/Object';
      this.interfaces = interfaces || []; this.access = access == null ? (ACC.PUBLIC | ACC.SUPER) : access;
      this.fields = []; this.methods = []; this.annotations = []; this.version = 61; // Java 17 (Minecraft 1.20.1)
    }
    field(access, name, desc) { this.fields.push({ access, name, desc }); return this; }
    // build(code) arma el método; maxLocals se calcula de los argumentos si no se da
    method(access, name, desc, build, maxLocals) {
      const locals = maxLocals != null ? maxLocals : argSlots(desc) + ((access & ACC.STATIC) ? 0 : 1);
      const code = new Code(this.cp, locals);
      build(code);
      if (code.sp !== 0 && retSlots(desc) === 0) throw new Error('pila sin vaciar en ' + this.name + '.' + name + ' (' + code.sp + ')');
      this.methods.push({ access, name, desc, code });
      return this;
    }
    // constructor vacío que llama al del padre
    defaultInit(access) { const s = this.superName; return this.method(access == null ? ACC.PUBLIC : access, '<init>', '()V', (c) => { c.aload(0).invokespecial(s, '<init>', '()V').ret(); }); }
    // anotación visible en tiempo de ejecución con valores de texto: { type:'Lx/Y;', values:{value:'abc'} }
    annotate(type, values) { this.annotations.push({ type, values: values || {} }); return this; }
    bytes() {
      const cp = this.cp;
      const thisI = cp.cls(this.name), supI = cp.cls(this.superName), itf = this.interfaces.map(i => cp.cls(i));
      const fieldsB = new Bytes();
      fieldsB.u2(this.fields.length);
      for (const f of this.fields) fieldsB.u2(f.access).u2(cp.utf8(f.name)).u2(cp.utf8(f.desc)).u2(0);
      const codeName = cp.utf8('Code');
      const methB = new Bytes();
      methB.u2(this.methods.length);
      for (const m of this.methods) {
        const code = m.code.b.bytes();
        methB.u2(m.access).u2(cp.utf8(m.name)).u2(cp.utf8(m.desc)).u2(1);
        methB.u2(codeName).u4(12 + code.length).u2(m.code.max).u2(m.code.maxLocals).u4(code.length).raw(code).u2(0).u2(0);
      }
      const attrs = new Bytes(); let nAttrs = 0;
      if (this.annotations.length) {
        const ab = new Bytes(); ab.u2(this.annotations.length);
        for (const an of this.annotations) {
          const keys = Object.keys(an.values);
          ab.u2(cp.utf8(an.type)).u2(keys.length);
          for (const k of keys) ab.u2(cp.utf8(k)).u1(0x73 /* 's' */).u2(cp.utf8(String(an.values[k])));
        }
        attrs.u2(cp.utf8('RuntimeVisibleAnnotations')).u4(ab.length).raw(ab.a); nAttrs++;
      }
      const srcI = cp.utf8('SourceFile'), srcV = cp.utf8('ForjaModMaker'); attrs.u2(srcI).u4(2).u2(srcV); nAttrs++;
      const out = new Bytes();
      out.u4(0xCAFEBABE).u2(0).u2(this.version);
      cp.write(out);
      out.u2(this.access).u2(thisI).u2(supI).u2(itf.length); itf.forEach(i => out.u2(i));
      out.raw(fieldsB.a).raw(methB.a).u2(nAttrs).raw(attrs.a);
      return out.bytes();
    }
  }

  const api = { ClassFile, ACC, argSlots };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ForjaClass = api;
})(typeof window !== 'undefined' ? window : globalThis);
