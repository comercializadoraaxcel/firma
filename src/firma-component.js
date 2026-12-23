const React = require('react');

const h = React.createElement;

function FirmaComponent({ email, firmaRef, name, url, postion, images }) {
  const image = (src, style) => h('img', { src, style });
  const textCell = (style, children) => h('td', { style }, children);

  return h(
    'div',
    {
      ref: firmaRef,
      style: { background: '#fff', padding: '1px', display: 'inline-block' }
    },
    h('link', {
      href: 'https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;700&family=Roboto+Slab:wght@400;700&display=swap',
      rel: 'stylesheet'
    }),
    h(
      'table',
      {
        cellPadding: 0,
        cellSpacing: 0,
        style: {
          fontFamily: "'Roboto Slab', Arial, sans-serif",
          fontSize: '13px',
          color: '#333333',
          borderCollapse: 'collapse'
        }
      },
      h(
        'tbody',
        null,
        h(
          'tr',
          null,
          textCell(
            { borderLeft: '#d71f16 7px solid', verticalAlign: 'middle' },
            image(images.logo, { height: '120px' })
          ),
          textCell(
            { verticalAlign: 'middle' },
            h(
              'table',
              { cellPadding: 0, cellSpacing: 0, style: { borderCollapse: 'collapse' } },
              h(
                'tbody',
                null,
                h('tr', { key: 'name' }, textCell(
                  { paddingBottom: '2px', paddingTop: '25px' },
                  h('span', {
                    style: {
                      fontFamily: "'Archivo Black', Arial, sans-serif",
                      fontSize: '14px', color: '#000000', fontWeight: 'bold'
                    }
                  }, name)
                )),
                h('tr', { key: 'cargo' }, textCell(
                  { paddingBottom: '25px' },
                  h('span', {
                    style: {
                      fontFamily: "'Inter', Arial, sans-serif",
                      fontSize: '10px', color: '#666666', textTransform: 'uppercase',
                      fontWeight: 'bold', letterSpacing: '0.5px'
                    }
                  }, postion)
                )),
                h('tr', { key: 'email' }, textCell(
                  {
                    paddingBottom: '3px', fontSize: '12px', color: '#555',
                    fontFamily: "'Roboto Slab', Arial, sans-serif", verticalAlign: 'bottom'
                  },
                  image(images.emailIcon, { width: '15px', paddingRight: '2px', verticalAlign: 'bottom' }),
                  h('a', { href: `mailto:${email}`, style: { color: '#000000', textDecoration: 'underline' } }, email)
                )),
                h('tr', { key: 'website' }, textCell(
                  { paddingBottom: '3px', fontSize: '12px', color: '#555', fontFamily: "'Roboto Slab', Arial, sans-serif" },
                  image(images.websiteIcon, { width: '15px', paddingRight: '2px', verticalAlign: 'bottom' }),
                  h('a', { href: `https://${url}`, target: '_blank', style: { color: '#000000', textDecoration: 'underline' } }, url)
                )),
                h('tr', { key: 'location' }, textCell(
                  { fontSize: '12px', color: '#555', paddingBottom: '25px', fontFamily: "'Roboto Slab', Arial, sans-serif" },
                  image(images.locationIcon, { width: '15px', paddingRight: '2px', verticalAlign: 'bottom' }),
                  h('a', { href: 'https://maps.app.goo.gl/Jq1nxBB6ohNshoav7', target: '_blank', style: { color: '#000000', textDecoration: 'underline' } }, 'Cr. 48 B #99 Sur 59, Bodega 23, Parque Industrial San Bartolomé, La Estrella, Antioquia.')
                ))
              )
            )
          )
        )
      )
    )
  );
}

module.exports = FirmaComponent;
