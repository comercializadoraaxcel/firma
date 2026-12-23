import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import FirmaComponent from "./firma-component";

function App() {
  const [name, setName] = useState(__NOMBRE_INICIAL__);
  const [postion, setPostion] = useState(__CARGO_INICIAL__);
  const [email, setEmail] = useState(__ALIAS_INICIAL__ + "@" + __DOMINIO_FIRMA__);

  const firmaRef = useRef(null);

  const handleCopiarTablaHTML = () => {
    const el = firmaRef.current;
    if (!el) return;

    const contenidoHTML = el.innerHTML;

    const blobHtml = new Blob([contenidoHTML], { type: "text/html" });
    const blobText = new Blob([el.innerText], { type: "text/plain" });

    navigator.clipboard
      .write([
        new ClipboardItem({
          "text/html": blobHtml,
          "text/plain": blobText
        })
      ])
      .catch((err) => {
        console.error("Error al copiar: ", err);
      });
  };

  return (
    <div
      style={{ padding: "20px", fontFamily: "Roboto Slab, Arial, sans-serif" }}
    >
      <div style={{ marginBottom: "15px" }}>
        <label>Nombre: </label>
        <br />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: "5px", width: "250px" }}
        />
        <br />
        <br />
        <label>Cargo: </label>
        <br />
        <input
          value={postion}
          onChange={(e) => setPostion(e.target.value)}
          style={{ padding: "5px", width: "250px" }}
        />
        <br />
        <br />
        <label>Email: </label>
        <br />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: "5px", width: "250px" }}
        />
      </div>

      <FirmaComponent
        firmaRef={firmaRef}
        name={name}
        email={email}
        postion={postion}
        url={__DOMINIO_FIRMA__}
        images={{
          logo: "LOGO",
          emailIcon: "https://fa2png.com/fa/solid/envelope/000000/128.png",
          websiteIcon: "https://fa2png.com/fa/solid/globe/000000/128.png",
          locationIcon: "https://fa2png.com/fa/solid/location-pin/000000/128.png"
        }}
      />

      <div style={{ marginTop: "15px" }}>
        <button
          onClick={handleCopiarTablaHTML}
          style={{
            background: "#d71f16",
            color: "#fff",
            border: "none",
            padding: "10px 16px",
            cursor: "pointer",
            fontWeight: "bold",
            borderRadius: "4px"
          }}
        >
          Copiar Firma
        </button>
      </div>
    </div>
  );
}

const container = document.getElementById("app");
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
