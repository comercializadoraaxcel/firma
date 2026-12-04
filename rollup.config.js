const fs = require("node:fs");
const path = require("node:path");
const babel = require("@rollup/plugin-babel").default;
const commonjs = require("@rollup/plugin-commonjs");
const resolve = require("@rollup/plugin-node-resolve").default;
const replace = require("@rollup/plugin-replace").default;

const imageNames = {
  logo: "descarga.png",
  email: "correo.png",
  website: "mundo.png",
  location: "punto.png"
};

function pngAsDataUrl(filename) {
  const filePath = path.join(__dirname, "src", "img", filename);
  const encoded = fs.readFileSync(filePath).toString("base64");
  return `data:image/png;base64,${encoded}`;
}

function inlinePngs() {
  return {
    name: "inline-pngs",
    transform(code, id) {
      if (!id.endsWith(".jsx")) return null;

      const images = Object.fromEntries(
        Object.entries(imageNames).map(([key, filename]) => [key, pngAsDataUrl(filename)])
      );

      let transformed = code.replace(
        /data:image\/png;base64,[A-Za-z0-9+/=]+/g,
        images.logo
      );
      transformed = transformed
        .replace(/https:\/\/fa2png\.com\/fa\/solid\/envelope\/000000\/128\.png/g, images.email)
        .replace(/https:\/\/fa2png\.com\/fa\/solid\/globe\/000000\/128\.png/g, images.website)
        .replace(/https:\/\/fa2png\.com\/fa\/solid\/location-pin\/000000\/128\.png/g, images.location);

      return { code: transformed, map: null };
    }
  };
}

function copyHtml() {
  return {
    name: "copy-html",
    writeBundle() {
      fs.copyFileSync(
        path.join(__dirname, "public", "index.html"),
        path.join(__dirname, "dist", "index.html")
      );
    }
  };
}

module.exports = {
  input: "src/index.jsx",
  output: {
    dir: "dist",
    entryFileNames: "bundle.js",
    format: "iife",
    sourcemap: true,
    name: "FirmaApp"
  },
  plugins: [
    inlinePngs(),
    copyHtml(),
    replace({
      preventAssignment: true,
      "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "development")
    }),
    resolve({ extensions: [".js", ".jsx"] }),
    commonjs(),
    babel({
      babelHelpers: "bundled",
      presets: [["@babel/preset-react", { runtime: "automatic" }]],
      extensions: [".js", ".jsx"]
    })
  ]
};
