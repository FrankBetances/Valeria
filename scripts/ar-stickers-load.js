// Carga los TS puros de las pegatinas desde Node (gate y export).
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (parent?.filename?.endsWith('.ts') && request.startsWith('.')) {
    const base = path.resolve(path.dirname(parent.filename), request);
    for (const f of [`${base}.ts`, path.join(base, 'index.ts')]) {
      if (fs.existsSync(f)) return resolve.call(this, f, parent, isMain, options);
    }
  }
  return resolve.call(this, request, parent, isMain, options);
};
Module._extensions['.ts'] = (module, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: filename,
  });
  module._compile(out.outputText, filename);
};

module.exports = { ROOT, load: (rel) => require(path.join(ROOT, rel)) };
