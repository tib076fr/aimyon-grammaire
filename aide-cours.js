// ============================================================
//  AIDE-MÉMOIRE DES PHRASES DE COURS (aide-cours.html) : tout sur
//  un écran, pour l'avoir sous les yeux pendant le cours.
//  Données : data-cours.js.
// ============================================================
(function () {
  const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const enHtml = (t) => echapper(t).replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
  // Texte français avec du japonais : le japonais reçoit lang="ja"
  const mixte = (t) => enHtml(t).replace(/(?:<ruby>.*?<\/ruby>|[ぁ-ゖァ-ヺー一-龯々〇「」『』〜。、！？…])+/g, (m) => `<span lang="ja">${m}</span>`);
  const formePolie = (note) => {
    const i = (note || "").indexOf("Forme polie : ");
    return i < 0 ? "" : note.slice(i + "Forme polie : ".length).trim();
  };

  const phrases = PHRASES_COURS.map((p) => {
    const poli = formePolie(p.note);
    return `<li class="aide-carte">
      <p class="aide-fr">${echapper(p.fr)}</p>
      <p class="aide-ja" lang="ja">${enHtml(p.ja)}</p>
      ${poli ? `<p class="aide-poli"><span class="aide-etiquette">Poli</span> <span lang="ja">${enHtml(poli)}</span></p>` : ""}
    </li>`;
  }).join("");
  const fillers = FILLERS_COURS.map((p) => {
    const poli = formePolie(p.note);
    const reste = (poli ? p.note.slice(0, p.note.indexOf("Forme polie : ")) : p.note || "").trim();
    return `<li class="aide-carte">
      <p class="aide-ja" lang="ja">${enHtml(p.ja)}</p>
      <p class="aide-fr">${echapper(p.fr)}</p>
      ${reste ? `<p class="aide-poli">${mixte(reste)}</p>` : ""}
      ${poli ? `<p class="aide-poli"><span class="aide-etiquette">Poli</span> <span lang="ja">${enHtml(poli)}</span></p>` : ""}
    </li>`;
  }).join("");

  document.getElementById("aide-cours").innerHTML = `
    <section class="aide-bloc aide-phrases" aria-labelledby="titre-aide-phrases">
      <h2 id="titre-aide-phrases">Les phrases</h2>
      <ul class="aide-grille">${phrases}</ul>
    </section>
    <section class="aide-bloc aide-fillers" aria-labelledby="titre-aide-fillers">
      <h2 id="titre-aide-fillers">Pour meubler</h2>
      <ul class="aide-grille">${fillers}</ul>
    </section>`;
})();
