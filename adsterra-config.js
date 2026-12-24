/* Adsterra banner units.
   key + src come from each unit's GET CODE popup in the Adsterra dashboard.
   This file is loaded as a normal blocking script so the inline calls next to
   each ad slot can use it while the document is still parsing.

   Why document.write here instead of building the node with createElement:
   Adsterra's banner tag reads ONE global window.atOptions. Written inline, in
   document order, during parsing, each tag gets its own atOptions and runs
   synchronously — which is exactly how the supplier's snippet is designed to
   be used. Loading the same tags from a custom iframe is NOT allowed by
   Adsterra's terms without their prior written consent.
   Leave a key empty to disable that unit. */
window.ADSTERRA = {
  banners: {
    '320x50': {
      key: 'aa5fffbde200d747aede17f85ba34a88',
      src: 'https://bancadeltempoidea.org/22/aa5fffbde200d747aede17f85ba34a88'
    },
    '728x90': {
      key: 'ccd9dce6989059cbe55cd55b22ca0265',
      src: 'https://bancadeltempoidea.org/22/ccd9dce6989059cbe55cd55b22ca0265'
    },
    '300x250': {
      key: 'f62e1ec32f12fd886bbbdf30acf66e12',
      src: 'https://bancadeltempoidea.org/22/f62e1ec32f12fd886bbbdf30acf66e12'
    },
    '160x600': {
      key: '6f6fe03e4387735440b6c7ceda6c1e25',
      src: 'https://bancadeltempoidea.org/22/6f6fe03e4387735440b6c7ceda6c1e25'
    },
    /* Radio section banner. Create a NEW unit in Adsterra for this slot
       (do not reuse the sidebar 300x250 code), then paste its key/src here and
       set width/height to the size you picked. Empty key = hidden. */
    'radio': {
      key: '0443a266cddaadd6e5cad549fdf482c4',
      src: 'https://bancadeltempoidea.org/22/0443a266cddaadd6e5cad549fdf482c4',
      width: 468,
      height: 60
    }
  }
};

/* Called from an inline <script> right after the slot's container, while the
   parser is still running. Writes the supplier's two script tags. */
window.adsterraInline = function(hostId, size, width, height){
  var host = document.getElementById(hostId);
  if (!host || !size) return;
  var b = window.ADSTERRA && window.ADSTERRA.banners && window.ADSTERRA.banners[size];
  if (!b || !b.key) return;
  if (!width) width = b.width;
  if (!height) height = b.height;
  var src = b.src || ('https://www.highperformanceformat.com/' + b.key + '/invoke.js');
  var opts = JSON.stringify({key:b.key, format:'iframe', height:height, width:width, params:{}});
  host.hidden = false;
  document.write('<scr' + 'ipt>atOptions=' + opts + ';<' + '/scr' + 'ipt>');
  document.write('<scr' + 'ipt data-cfasync="false" src="' + src + '"><' + '/scr' + 'ipt>');
};
