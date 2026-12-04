

export default function Firma({ email, firmaRef, name, url, postion }) {
  return (<div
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
            src="LOGO"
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
                  href={`https://${url}`}
                  target="_blank"
                  style={{ color: "#000000", textDecoration: "underline" }}
                >
                  {url}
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
                  Cr. 48 B #99 Sur 59, Bodega 23, Parque Industrial San Bartolomé, La Estrella, Antioquia.
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </div>
  );
}
