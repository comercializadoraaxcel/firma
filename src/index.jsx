import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [name, setName] = useState("Jose");
  const [postion, setPostion] = useState("Systems Administrator");
  const [email, setEmail] = useState("hola@comercializadoraaxcel.com");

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

      <div
        ref={firmaRef}
        style={{
          background: "#fff",
          padding: "1px",
          display: "inline-block"
        }}
      >
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;700&family=Roboto+Slab:wght@400;700&display=swap"
          rel="stylesheet"
        />

        <table
          cellPadding="0"
          cellSpacing="0"
          style={{
            fontFamily: "'Roboto Slab', Arial, sans-serif",
            fontSize: "13px",
            color: "#333333",
            borderCollapse: "collapse"
          }}
        >
          <tr>
            <td
              style={{
                borderLeft: "#d71f16 7px solid",
                verticalAlign: "middle"
              }}
            >
              <img
                style={{
                  height: "120px"
                }}
                alt="Axcel International"
                src="data:image/png;base64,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"
              />
            </td>
            <td style={{ verticalAlign: "middle" }}>
              <table
                cellPadding="0"
                cellSpacing="0"
                style={{ borderCollapse: "collapse" }}
              >
                <tr>
                  <td style={{ paddingBottom: "2px", paddingTop: "25px" }}>
                    <span
                      style={{
                        fontFamily: "'Archivo Black', Arial, sans-serif",
                        fontSize: "14px",
                        color: "#000000",
                        fontWeight: "bold"
                      }}
                    >
                      {name}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style={{ paddingBottom: "25px" }}>
                    <span
                      style={{
                        fontFamily: "'Inter', Arial, sans-serif",
                        fontSize: "10px",
                        color: "#666666",
                        textTransform: "uppercase",
                        fontWeight: "bold",
                        letterSpacing: "0.5px"
                      }}
                    >
                      {postion}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      paddingBottom: "3px",
                      fontSize: "12px",
                      color: "#555",
                      fontFamily: "'Roboto Slab', Arial, sans-serif",
                      verticalAlign: "bottom"
                    }}
                  >
                    <img
                      style={{
                        width: "15px",
                        paddingRight: "2px",
                        verticalAlign: "bottom"
                      }}
                      src="https://fa2png.com/fa/solid/envelope/000000/128.png"
                    />
                    <a
                      href={`mailto:${email}`}
                      style={{ color: "#000000", textDecoration: "underline" }}
                    >
                      {email}
                    </a>
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      paddingBottom: "3px",
                      fontSize: "12px",
                      color: "#555",
                      fontFamily: "'Roboto Slab', Arial, sans-serif"
                    }}
                  >
                    <img
                      style={{
                        width: "15px",
                        paddingRight: "2px",
                        verticalAlign: "bottom"
                      }}
                      src="https://fa2png.com/fa/solid/globe/000000/128.png"
                    />
                    <a
                      href="https://axcelinternational.com/"
                      target="_blank"
                      style={{ color: "#000000", textDecoration: "underline" }}
                    >
                      axcelinternational.com
                    </a>
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      fontSize: "12px",
                      color: "#555",
                      paddingBottom: "25px",
                      fontFamily: "'Roboto Slab', Arial, sans-serif"
                    }}
                  >
                    <img
                      style={{
                        width: "15px",
                        paddingRight: "2px",
                        verticalAlign: "bottom"
                      }}
                      src="https://fa2png.com/fa/solid/location-pin/000000/128.png"
                    />
                    <a
                      href="https://maps.app.goo.gl/Jq1nxBB6ohNshoav7"
                      target="_blank"
                      style={{ color: "#000000", textDecoration: "underline" }}
                    >
                      Bodega 23, Cra. 48 #99 Sur, La Estrella, Antioquia
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </div>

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
