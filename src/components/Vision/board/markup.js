// Lövhənin HTML skeleti (engine.js bunu səhifəyə qoyur)
export default `<div class="top">
 <nav id="tabs" aria-label="Lövhələr"></nav>
 <div class="tools">
  <button id="bNew" title="Yeni lövhə"><svg class="i"><path d="M10 4v12M4 10h12"/></svg><span>Yeni lövhə</span></button>
  <button id="bNote" title="Stiker qeyd əlavə et"><svg class="i"><path d="M3 3h14v9l-5 5H3zM12 17v-5h5"/></svg><span>Qeyd</span></button>
  <button id="bUp" title="Kompüter və ya telefondan şəkil yüklə"><svg class="i"><path d="M3 4h14v12H3zM3 14l4-4 3 3 3-4 4 4M7 7.5v.01"/></svg><span>Şəkil yüklə</span></button>
  <button id="bDown" title="Lövhəni şəkil kimi endir"><svg class="i"><path d="M10 3v10M6 9l4 4 4-4M4 17h12"/></svg><span>Endir</span></button>
  <button id="bUndo" title="Geri al (Ctrl+Z)" disabled><svg class="i"><path d="M7 4 3 8l4 4M3 8h9a4 4 0 0 1 0 8H8"/></svg></button>
  <button id="bPanel" class="go" title="Şəkil axtar" aria-expanded="false"><svg class="i"><circle cx="9" cy="9" r="5.5"/><path d="m13.5 13.5 4 4"/></svg><span>Axtar</span></button>
 </div>
</div>
<div id="view"><div id="zoom" role="group" aria-label="Miqyas"><button id="zOut" type="button" title="Kiçilt" aria-label="Kiçilt">−</button><button id="zIn" type="button" title="Böyüt" aria-label="Böyüt">+</button><button id="zFit" type="button" title="Bütün lövhəni göstər" hidden>Hamısı</button></div><div id="size"><div id="board">
 <div id="cork"></div><i class="w t"></i><i class="w b"></i><i class="w l"></i><i class="w r"></i>
 <div id="items"></div>
 <div id="empty"><div id="emptyBox">Lövhə açılır…</div></div>
</div></div></div>
<aside id="panel" hidden aria-label="Şəkil axtarışı">
 <form id="f"><input id="q" type="search" placeholder="Yaz, şəkillər özü çıxacaq" aria-label="Google-da şəkil axtar" autocomplete="off"><a class="btn go" id="go" href="https://www.google.com/search?udm=2&amp;q=" target="_blank" rel="noopener">Axtar</a><button type="button" id="px" title="Paneli bağla"><svg class="i"><path d="m5 5 10 10M15 5 5 15"/></svg></button></form>
 <div id="res">
  <div class="chips" id="chips"></div>
  <div id="how">
   <ol id="steps"><li>Sözü yazıb «Axtar» düyməsini bas. Google Şəkillər yeni vərəqdə açılacaq.</li><li>Bəyəndiyin şəkilə sağ klik edib «Şəkli kopyala» seç.</li><li>Bura qayıdıb Ctrl+V (Mac-də ⌘V) bas. Şəkil polaroid kimi lövhəyə düşəcək. Telefonda isə şəkli yadda saxla, sonra aşağıdakı düymə ilə yüklə.</li></ol>
   <button id="drop" type="button">Kompüter və ya telefondan şəkil seç, yaxud faylı bura burax</button>
  </div>
  <div id="live" hidden><p id="msg"></p><div id="grid"></div><button id="more" hidden style="width:100%">Daha çox göstər</button></div>
 </div>
</aside>
<div id="bar" hidden></div>
<div id="toast" role="status" hidden></div>
<input id="file" type="file" accept="image/*" multiple hidden>
<dialog id="dNew"><form method="dialog"><h2>Yeni lövhə</h2>
 <label>Lövhənin adı<input type="text" id="nName" maxlength="40" placeholder="Məsələn: Leylanın 2027-si"></label>
 <label class="c"><input type="radio" name="st" id="stT" checked>Hazır düzümlə başla</label>
 <label class="c"><input type="radio" name="st" id="stE">Boş lövhə</label>
 <label class="c" id="openL"><input type="checkbox" id="nOpen">Başqaları da bu lövhəyə əlavə edə bilsin</label>
 <div class="r"><button value="no" formnovalidate>Ləğv et</button><button value="ok" class="go">Yarat</button></div></form></dialog>
<dialog id="dEd"><form method="dialog"><h2>Lövhəni dəyiş</h2>
 <label>Lövhənin adı<input type="text" id="eName" maxlength="40"></label>
 <div class="r"><button value="del" id="eDel">Lövhəni sil</button><button value="no">Ləğv et</button><button value="ok" class="go">Yadda saxla</button></div></form></dialog>`;
